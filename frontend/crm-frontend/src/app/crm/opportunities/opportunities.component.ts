import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CrmService } from '../../services/crm.service';
import { OpportunityService } from '../../services/opportunity.service';
import { AuthService } from '../../services/auth.service';
import { DocumentService } from '../../services/document.service';
import { 
  Account, 
  Contact, 
  Opportunity, 
  OpportunityStage, 
  CreateOpportunityRequest, 
  UpdateOpportunityRequest,
  UpdateStageRequest,
  UIDocument,
  DocumentUploadRequest,
  PaginatedResponse,
  PaginationParams
} from '../../models';

@Component({
  selector: 'app-opportunities',
  templateUrl: './opportunities.component.html',
  styleUrl: './opportunities.component.scss'
})
export class OpportunitiesComponent implements OnInit {
  opportunities: Opportunity[] = [];
  accounts: Account[] = [];
  contacts: Contact[] = [];
  selectedOpportunity: Opportunity | null = null;
  opportunityForm: FormGroup;
  isLoading = false;
  isFormVisible = false;
  isEditing = false;
  isStageChangeModalVisible = false;
  stageChangeForm: FormGroup;
  isDocumentModalVisible = false;
  selectedFile: File | null = null;
  documents: UIDocument[] = []; // Lista de documentos de la oportunidad actual
  loadingDocuments = false;
  errorMessage = '';
  successMessage = '';

  // Pagination properties
  currentPage = 1;
  pageSize = 10;
  totalElements = 0;
  totalPages = 0;
  hasNext = false;
  hasPrevious = false;

  // Enum values for template
  opportunityStages = Object.values(OpportunityStage);
  
  // Obtener estados disponibles para creación (todos excepto NO_SALE)
  getAvailableStagesForCreation(): OpportunityStage[] {
    return this.opportunityStages.filter(stage => stage !== OpportunityStage.NO_SALE);
  }

  // Obtener estados disponibles para transición desde un estado actual
  getAvailableStagesForTransition(currentStage: OpportunityStage): OpportunityStage[] {
    const stageOrder = {
      [OpportunityStage.PREPARATION]: 1,
      [OpportunityStage.PRESENTATION]: 2,
      [OpportunityStage.NEGOTIATION]: 3,
      [OpportunityStage.SALE]: 4,
      [OpportunityStage.NO_SALE]: 4
    };

    const currentOrder = stageOrder[currentStage];
    
    // Si ya está en una etapa final, no puede cambiar
    if (currentStage === OpportunityStage.SALE || currentStage === OpportunityStage.NO_SALE) {
      return [];
    }

    // Solo puede avanzar hacia etapas posteriores
    return this.opportunityStages.filter(stage => {
      const stageOrderValue = stageOrder[stage];
      return stageOrderValue > currentOrder;
    });
  }

  constructor(
    private crmService: CrmService,
    private opportunityService: OpportunityService,
    private fb: FormBuilder,
    private authService: AuthService,
    public documentService: DocumentService
  ) {
    this.opportunityForm = this.fb.group({
      description: ['', [Validators.required, Validators.minLength(3)]],
      estimatedValue: ['', [Validators.required, Validators.min(1)]],
      stage: [OpportunityStage.PREPARATION, [Validators.required]],
      expectedCloseDate: ['', [Validators.required, this.futureDateValidator]],
      accountId: [null, [Validators.required]]
    });

    this.stageChangeForm = this.fb.group({
      toStage: ['', [Validators.required]],
      description: ['', [Validators.required, Validators.minLength(10)]]
    });
  }

  ngOnInit() {
    this.loadAccounts();
    this.loadOpportunities();
  }

  loadAccounts() {
    this.crmService.getAccounts().subscribe({
      next: (accounts) => {
        this.accounts = accounts;
      },
      error: (error) => {
        this.errorMessage = error.message;
      }
    });
  }

  loadContactsForAccount(accountId: number) {
    this.crmService.getContactsByAccount(accountId).subscribe({
      next: (contacts) => {
        this.contacts = contacts;
      },
      error: (error) => {
        console.error('Error loading contacts:', error);
      }
    });
  }

  onAccountChange(accountId: number) {
    // Account selected - no additional action needed for opportunities
  }

  loadOpportunities() {
    this.isLoading = true;
    const params: PaginationParams = {
      page: this.currentPage,
      size: this.pageSize
    };

    this.opportunityService.getOpportunitiesPaginated(params).subscribe({
      next: (response: PaginatedResponse<Opportunity>) => {
        this.opportunities = response.content;
        this.totalElements = response.totalElements;
        this.totalPages = response.totalPages;
        // El backend devuelve currentPage basado en 0, pero el frontend usa basado en 1
        this.currentPage = (response.currentPage || 0) + 1;
        this.pageSize = response.pageSize;
        this.hasNext = response.hasNext;
        this.hasPrevious = response.hasPrevious;
        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage = 'Error loading opportunities';
        this.isLoading = false;
      }
    });
  }

  onPageChange(page: number) {
    this.currentPage = page;
    this.loadOpportunities();
  }

  onPageSizeChange(size: number) {
    this.pageSize = size;
    this.currentPage = 1; // Reset to first page when changing page size
    this.loadOpportunities();
  }

  getPageNumbers(): number[] {
    const pages: number[] = [];
    const maxPagesToShow = 5;
    const half = Math.floor(maxPagesToShow / 2);
    
    let start = Math.max(1, this.currentPage - half);
    let end = Math.min(this.totalPages, start + maxPagesToShow - 1);
    
    if (end - start + 1 < maxPagesToShow) {
      start = Math.max(1, end - maxPagesToShow + 1);
    }
    
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    
    return pages;
  }

  showCreateForm() {
    this.isFormVisible = true;
    this.isEditing = false;
    this.selectedOpportunity = null;
    this.opportunityForm.reset();
    this.opportunityForm.patchValue({
      stage: OpportunityStage.PREPARATION
    });
    this.clearMessages();
  }

  showEditForm(opportunity: Opportunity) {
    this.isFormVisible = true;
    this.isEditing = true;
    this.selectedOpportunity = opportunity;
    
    this.opportunityForm.patchValue({
      description: opportunity.description || '',
      estimatedValue: opportunity.estimatedValue,
      stage: opportunity.stage,
      expectedCloseDate: opportunity.expectedCloseDate,
      accountId: opportunity.accountId
    });
    this.clearMessages();
  }

  hideForm() {
    this.isFormVisible = false;
    this.isEditing = false;
    this.selectedOpportunity = null;
    this.opportunityForm.reset();
    this.contacts = [];
    this.clearMessages();
  }

  onSubmit() {
    if (this.opportunityForm.valid) {
      this.isLoading = true;
      this.clearMessages();

      if (this.isEditing && this.selectedOpportunity) {
        this.updateOpportunity();
      } else {
        this.createOpportunity();
      }
    }
  }

  private createOpportunity() {
    const createRequest: CreateOpportunityRequest = {
      accountId: Number(this.opportunityForm.value.accountId),
      description: this.opportunityForm.value.description,
      stage: this.opportunityForm.value.stage,
      estimatedValue: Number(this.opportunityForm.value.estimatedValue),
      expectedCloseDate: this.opportunityForm.value.expectedCloseDate
    };

    this.opportunityService.createOpportunity(createRequest).subscribe({
      next: (opportunity) => {
        this.successMessage = 'Oportunidad creada exitosamente';
        this.hideForm();
        this.isLoading = false;
        // Recargar oportunidades para garantizar datos completos
        this.loadOpportunities();
      },
      error: (error) => {
        this.errorMessage = 'Error al crear la oportunidad';
        this.isLoading = false;
      }
    });
  }

  private updateOpportunity() {
    if (!this.selectedOpportunity || !this.selectedOpportunity.id) return;

    const updateRequest: UpdateOpportunityRequest = {
      description: this.opportunityForm.value.description,
      stage: this.opportunityForm.value.stage,
      estimatedValue: Number(this.opportunityForm.value.estimatedValue),
      expectedCloseDate: this.opportunityForm.value.expectedCloseDate
    };

    this.opportunityService.updateOpportunity(this.selectedOpportunity.id, updateRequest).subscribe({
      next: (opportunity) => {
        // Force array update to trigger change detection
        const index = this.opportunities.findIndex(opp => opp.id === this.selectedOpportunity!.id);
        if (index !== -1) {
          this.opportunities = [
            ...this.opportunities.slice(0, index),
            opportunity,
            ...this.opportunities.slice(index + 1)
          ];
        }
        this.successMessage = 'Oportunidad actualizada exitosamente';
        this.hideForm();
        this.isLoading = false;
        // Reload opportunities to ensure we have the complete data
        this.loadOpportunities();
      },
      error: (error) => {
        this.errorMessage = 'Error al actualizar la oportunidad';
        this.isLoading = false;
      }
    });
  }

  saveOpportunity() {
    const opportunityData = {
      ...this.opportunityForm.value,
      estimatedValue: parseFloat(this.opportunityForm.value.estimatedValue).toFixed(2) // Ensure precision
    };

    this.opportunityService.createOpportunity(opportunityData).subscribe({
      next: () => {
        this.successMessage = 'Opportunity saved successfully';
        this.loadOpportunities();
      },
      error: (error: any) => { // Explicitly typed error
        this.errorMessage = error.message;
      }
    });
  }

  getAccountName(accountId: number): string {
    const account = this.accounts.find(acc => acc.id === accountId);
    return account ? account.name : 'Cuenta no encontrada';
  }

  getStageDisplayName(stage: OpportunityStage): string {
    const stageNames: { [key in OpportunityStage]: string } = {
      [OpportunityStage.PREPARATION]: 'Preparación',
      [OpportunityStage.PRESENTATION]: 'Presentación',
      [OpportunityStage.NEGOTIATION]: 'Negociación',
      [OpportunityStage.SALE]: 'Venta',
      [OpportunityStage.NO_SALE]: 'No Venta'
    };
    return stageNames[stage] || stage;
  }

  getStageClass(stage: OpportunityStage): string {
    const stageClasses: { [key in OpportunityStage]: string } = {
      [OpportunityStage.PREPARATION]: 'badge bg-secondary',
      [OpportunityStage.PRESENTATION]: 'badge bg-info',
      [OpportunityStage.NEGOTIATION]: 'badge bg-warning',
      [OpportunityStage.SALE]: 'badge bg-success',
      [OpportunityStage.NO_SALE]: 'badge bg-danger'
    };
    return stageClasses[stage] || 'badge bg-secondary';
  }

  showDocuments(opportunity: Opportunity) {
    this.selectedOpportunity = opportunity;
    this.loadDocuments();
    this.isDocumentModalVisible = true;
    this.clearMessages();
  }

  loadDocuments() {
    if (!this.selectedOpportunity) return;
    
    this.loadingDocuments = true;
    this.documentService.getLeadDocuments(this.selectedOpportunity.id!).subscribe({
      next: (documents) => {
        this.documents = documents;
        this.loadingDocuments = false;
      },
      error: (error) => {
        this.errorMessage = 'Error al cargar documentos: ' + error.message;
        this.loadingDocuments = false;
      }
    });
  }

  uploadDocument() {
    if (!this.selectedFile || !this.selectedOpportunity) {
      this.errorMessage = 'Seleccione un archivo para subir';
      return;
    }

    const uploadRequest: DocumentUploadRequest = {
      name: this.selectedFile.name,
      file: this.selectedFile
    };

    this.isLoading = true;
    this.documentService.uploadDocument(this.selectedOpportunity.id!, uploadRequest).subscribe({
      next: (document) => {
        this.documents.push(document);
        this.successMessage = 'Documento subido exitosamente';
        this.selectedFile = null;
        this.isLoading = false;
        // Reset file input
        const fileInput = window.document.querySelector('#documentFile') as HTMLInputElement;
        if (fileInput) fileInput.value = '';
      },
      error: (error) => {
        this.errorMessage = 'Error al subir documento: ' + error.message;
        this.isLoading = false;
      }
    });
  }

  hideDocumentModal() {
    this.isDocumentModalVisible = false;
    this.selectedOpportunity = null;
    this.selectedFile = null;
  }

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      this.selectedFile = file;
    }
  }

  showStageChangeModal(opportunity: Opportunity) {
    this.selectedOpportunity = opportunity;
    
    // Verificar si la oportunidad puede cambiar de estado
    const availableStages = this.getAvailableStagesForTransition(opportunity.stage);
    if (availableStages.length === 0) {
      this.errorMessage = 'Esta oportunidad ya no puede cambiar de estado';
      return;
    }
    
    this.isStageChangeModalVisible = true;
    this.stageChangeForm.patchValue({
      toStage: '', // No preseleccionar ningún estado
      description: ''
    });
    this.clearMessages();
  }

  hideStageChangeModal() {
    this.isStageChangeModalVisible = false;
    this.selectedOpportunity = null;
    this.stageChangeForm.reset();
  }

  onStageChangeSubmit() {
    if (this.stageChangeForm.valid && this.selectedOpportunity) {
      const currentUser = this.authService.getCurrentUser();
      if (!currentUser) {
        this.errorMessage = 'Usuario no autenticado';
        return;
      }

      this.isLoading = true;
      const stageChangeRequest: UpdateStageRequest = {
        toStage: this.stageChangeForm.value.toStage,
        description: this.stageChangeForm.value.description,
        changedById: currentUser.id
      };

      this.opportunityService.updateStage(this.selectedOpportunity.id!, stageChangeRequest).subscribe({
        next: (response) => {
          // Update the opportunity in the list
          const index = this.opportunities.findIndex(opp => opp.id === this.selectedOpportunity!.id);
          if (index !== -1) {
            this.opportunities[index].stage = stageChangeRequest.toStage;
          }
          this.successMessage = 'Etapa actualizada exitosamente';
          this.hideStageChangeModal();
          this.isLoading = false;
        },
        error: (error) => {
          this.errorMessage = 'Error al actualizar la etapa';
          this.isLoading = false;
        }
      });
    }
  }

  getContactName(contactId: number | undefined): string {
    if (!contactId) return '-';
    const contact = this.contacts.find(cont => cont.id === contactId);
    return contact ? (contact.name || 'Sin nombre') : 'Contacto no encontrado';
  }

  getTotalValue(): number {
    return this.opportunities.reduce((sum, opp) => sum + (opp.estimatedValue || 0), 0);
  }

  getNegotiationCount(): number {
    return this.opportunities.filter(opp => opp.stage === OpportunityStage.NEGOTIATION).length;
  }

  getFormattedDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getDocumentIcon(type: string): string {
    if (!type) return 'bi-file-earmark';
    const lowerType = type.toLowerCase();
    if (lowerType.includes('pdf')) return 'bi-file-earmark-pdf';
    if (lowerType.includes('word') || lowerType.includes('document')) return 'bi-file-earmark-word';
    if (lowerType.includes('excel') || lowerType.includes('spreadsheet')) return 'bi-file-earmark-excel';
    if (lowerType.includes('image')) return 'bi-file-earmark-image';
    return 'bi-file-earmark';
  }

  getDocumentIconColor(type: string): string {
    if (!type) return 'text-secondary';
    const lowerType = type.toLowerCase();
    if (lowerType.includes('pdf')) return 'text-danger';
    if (lowerType.includes('word') || lowerType.includes('document')) return 'text-primary';
    if (lowerType.includes('excel') || lowerType.includes('spreadsheet')) return 'text-success';
    if (lowerType.includes('image')) return 'text-info';
    return 'text-secondary';
  }

  getAverageValue(): number {
    if (this.opportunities.length === 0) return 0;
    const total = this.getTotalValue();
    return total / this.opportunities.length;
  }

  // Custom validator for future dates
  futureDateValidator(control: any): { [key: string]: any } | null {
    if (control.value) {
      const selectedDate = new Date(control.value);
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Reset time to start of day
      
      if (selectedDate < today) {
        return { 'pastDate': { value: control.value } };
      }
    }
    return null;
  }

  private clearMessages() {
    this.errorMessage = '';
    this.successMessage = '';
  }

  downloadDocument(document: UIDocument) {
    console.log('Iniciando descarga de documento:', document);
    this.clearMessages();
    
    if (!this.selectedOpportunity) {
      this.errorMessage = 'No hay oportunidad seleccionada';
      return;
    }

    this.documentService.downloadDocument(this.selectedOpportunity.id!, document.id).subscribe({
      next: (blob) => {
        console.log('Blob recibido:', blob);
        if (blob.size === 0) {
          this.errorMessage = 'El archivo está vacío';
          return;
        }

        // Crear URL y descargar
        const url = window.URL.createObjectURL(blob);
        const a = window.document.createElement('a');
        a.href = url;
        a.download = document.fileName || `document_${document.id}`;
        a.style.display = 'none';
        window.document.body.appendChild(a);
        a.click();
        
        // Limpiar después de un breve delay
        setTimeout(() => {
          window.URL.revokeObjectURL(url);
          window.document.body.removeChild(a);
        }, 100);
        
        this.successMessage = `Descargando ${document.name || document.fileName}...`;
        setTimeout(() => this.successMessage = '', 3000);
      },
      error: (error) => {
        console.error('Error al descargar documento:', error);
        this.errorMessage = 'Error al descargar documento: ' + (error.error?.message || error.message || 'Error desconocido');
        setTimeout(() => this.errorMessage = '', 5000);
      }
    });
  }

  previewDocument(document: UIDocument) {
    this.documentService.previewDocument(document.leadId, document.id).subscribe({
      next: (blob) => {
        // Crear URL del blob y abrir en nueva ventana
        const url = window.URL.createObjectURL(blob);
        const newWindow = window.open(url, '_blank');
        
        // Limpiar la URL después de un tiempo para liberar memoria
        setTimeout(() => {
          window.URL.revokeObjectURL(url);
        }, 60000); // 1 minuto
        
        if (!newWindow) {
          this.errorMessage = 'No se pudo abrir el documento. Verifique que los popups estén habilitados.';
        }
      },
      error: (error) => {
        this.errorMessage = 'Error al previsualizar documento: ' + error.message;
      }
    });
  }

  formatDate(date: string | undefined): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString();
  }

  // Form getters for validation
  get description() { return this.opportunityForm.get('description'); }
  get estimatedValue() { return this.opportunityForm.get('estimatedValue'); }
  get stage() { return this.opportunityForm.get('stage'); }
  get expectedCloseDate() { return this.opportunityForm.get('expectedCloseDate'); }
  get accountId() { return this.opportunityForm.get('accountId'); }

  showDocumentModal(opportunity: Opportunity): void {
    this.selectedOpportunity = opportunity;
    console.log('Show documents for opportunity:', opportunity);
  }

  deleteOpportunity(opportunity: Opportunity): void {
    if (opportunity.id === null || opportunity.id === undefined) {
      console.error('Invalid opportunity ID:', opportunity.id);
      alert('No se puede eliminar la oportunidad debido a un ID inválido.');
      return;
    }

    if (confirm('¿Está seguro de que desea eliminar esta oportunidad?')) {
      this.opportunityService.deleteOpportunity(opportunity.id).subscribe({
        next: () => {
          this.loadOpportunities();
        },
        error: (error: any) => {
          console.error('Error deleting opportunity:', error);
          alert('Error al eliminar la oportunidad');
        }
      });
    }
  }
}
