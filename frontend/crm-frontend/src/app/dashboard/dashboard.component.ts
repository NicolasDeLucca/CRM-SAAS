import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CrmService } from '../services/crm.service';
import { OpportunityService } from '../services/opportunity.service';
import { AuthService } from '../services/auth.service';
import { DashboardService, DashboardData } from '../services/dashboard.service';
import { Account, Contact, AuthUser, Lead, Opportunity, OpportunityStage, PaginationParams, Enterprise, User } from '../models';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  currentUser: AuthUser | null = null;
  accounts: Account[] = [];
  leads: Lead[] = [];
  opportunities: Lead[] = []; // Inicializado como arreglo vacío para evitar errores
  isLoading = false;
  errorMessage = '';
  
  // Permission error handling
  permissionError = '';
  permissionMessage = '';

  // Saas Admin specific data
  isSaasAdmin = false;
  dashboardData: DashboardData | null = null;

  // RF7: Pagination
  currentPage = 1;
  pageSize = 5;
  totalElements = 0; // Cambiado de totalLeads

  // RF7: Filtering
  selectedAccountFilter: number | null = null;
  selectedStageFilter: OpportunityStage[] = [];
  stageFilterOptions = [
    { value: OpportunityStage.PREPARATION, label: 'Preparation' },
    { value: OpportunityStage.PRESENTATION, label: 'Presentation' },
    { value: OpportunityStage.NEGOTIATION, label: 'Negotiation' },
    { value: OpportunityStage.SALE, label: 'Sale' },
    { value: OpportunityStage.NO_SALE, label: 'No Sale' }
  ];

  // RF7: Charts data - opportunities by stage
  leadsByStage = {
    [OpportunityStage.PREPARATION]: 0,
    [OpportunityStage.PRESENTATION]: 0,
    [OpportunityStage.NEGOTIATION]: 0,
    [OpportunityStage.SALE]: 0,
    [OpportunityStage.NO_SALE]: 0
  };

  constructor(
    private crmService: CrmService,
    private opportunityService: OpportunityService,
    private authService: AuthService,
    private dashboardService: DashboardService,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef // Agregado para forzar la detección de cambios
  ) {}

  ngOnInit() {
    // Check for auto-login token from invitation
    this.route.queryParams.subscribe(params => {
      if (params['token'] && params['welcome']) {
        // Handle auto-login from invitation
        this.authService.autoLogin(params['token']);
        this.currentUser = this.authService.getCurrentUser();
        
        // Show welcome message
        console.log('Welcome! You have successfully joined the company.');
        
        // Clear URL parameters
        window.history.replaceState({}, document.title, window.location.pathname);
        
        this.loadDashboardData();
        return;
      }
      
      if (params['error'] === 'insufficient_permissions') {
        this.permissionError = params['error'];
        this.permissionMessage = params['message'] || 'You do not have sufficient permissions to access that feature.';
        // Clear the query params after showing the message
        setTimeout(() => {
          this.permissionError = '';
          this.permissionMessage = '';
        }, 10000); // Show for 10 seconds
      }
      
      if (params['error']) {
        // Handle invitation errors
        this.errorMessage = decodeURIComponent(params['error']);
        setTimeout(() => {
          this.errorMessage = '';
        }, 10000);
      }
    });
    
    this.currentUser = this.authService.getCurrentUser();
    this.checkIfSaasAdmin();
    this.loadDashboardData();
  }

  checkIfSaasAdmin() {
    this.isSaasAdmin = this.currentUser?.roles?.some(role => role.name === 'saas_admin') || false;
  }

  loadDashboardData() {
    this.isLoading = true;
    this.errorMessage = '';
    
    if (this.isSaasAdmin) {
      this.loadSaasAdminDashboard();
    } else {
      this.loadRegularDashboard();
    }
  }

  loadSaasAdminDashboard() {
    this.dashboardService.getDashboardData().subscribe({
      next: (data) => {
        this.dashboardData = data;
        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage = 'Error loading dashboard data: ' + (error.message || 'Unknown error');
        this.isLoading = false;
      }
    });
  }

  loadRegularDashboard() {
    // Load accounts for filtering
    this.crmService.getAccounts().subscribe({
      next: (accounts) => {
        this.accounts = accounts;
        this.loadLeads();
      },
      error: (error) => {
        this.errorMessage = 'Error loading accounts: ' + (error.message || 'Unknown error');
        this.isLoading = false;
      }
    });
  }

  loadLeads() {
    // Load all leads for statistics (non-paginated)
    this.opportunityService.getLeads().subscribe({
      next: (leads) => {
        this.leads = leads;
        this.calculateStageStatistics();
        // Now load the paginated open leads
        this.loadOpenLeadsPaginated();
      },
      error: (error) => {
        this.errorMessage = 'Error loading opportunities: ' + (error.message || 'Unknown error');
        this.isLoading = false;
      }
    });
  }

  loadOpenLeadsPaginated() {
    this.isLoading = true;

    this.opportunityService.getLeads().subscribe({
      next: (allLeads) => {
        let opportunities = allLeads.filter((lead: any) => 
          lead.stage !== OpportunityStage.SALE && lead.stage !== OpportunityStage.NO_SALE
        );

        if (this.selectedAccountFilter !== null && this.selectedAccountFilter !== undefined) {
          opportunities = opportunities.filter(lead => lead.accountId === this.selectedAccountFilter);
        }

        if (this.selectedStageFilter.length > 0) {
          opportunities = opportunities.filter(lead => this.selectedStageFilter.includes(lead.stage));
        }

        this.totalElements = opportunities.length;
        const startIndex = (this.currentPage - 1) * this.pageSize;
        const endIndex = startIndex + this.pageSize;
        this.opportunities = opportunities.slice(startIndex, endIndex);

        console.log('Recalculando oportunidades visibles:', this.opportunities);
        console.log('Índices de paginación:', { startIndex, endIndex });

        this.cdr.detectChanges(); // Forzar la detección de cambios

        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage = 'Error loading opportunities: ' + (error.message || 'Unknown error');
        this.isLoading = false;
      }
    });
  }

  // RF7: Calculate statistics for chart
  calculateStageStatistics() {
    // Reset counters
    Object.keys(this.leadsByStage).forEach(stage => {
      this.leadsByStage[stage as OpportunityStage] = 0;
    });

    // Count leads by stage
    this.leads.forEach(lead => {
      this.leadsByStage[lead.stage]++;
    });
  }

  // RF7: Filtering methods
  onAccountFilterChange(accountId: number | null) {
    this.selectedAccountFilter = accountId;
    this.currentPage = 1; // Reset to first page
    this.loadOpenLeadsPaginated();
  }

  onStageFilterChange(stage: OpportunityStage, checked: boolean) {
    if (checked) {
      if (!this.selectedStageFilter.includes(stage)) {
        this.selectedStageFilter.push(stage);
      }
    } else {
      this.selectedStageFilter = this.selectedStageFilter.filter(s => s !== stage);
    }
    this.currentPage = 1; // Reset to first page
    this.loadOpenLeadsPaginated();
  }

  clearFilters() {
    this.selectedAccountFilter = null;
    this.selectedStageFilter = [];
    this.currentPage = 1;
    this.loadOpenLeadsPaginated();
  }

  // RF7: Pagination methods
  onPageChange(page: number) {
    this.currentPage = page;
    this.loadOpenLeadsPaginated();
  }

  // Handle page size change
  onPageSizeChange(newPageSize: number): void {
    console.log('Dashboard - Cambiando tamaño de página de:', this.pageSize, 'a:', newPageSize);
    this.pageSize = newPageSize;
    this.currentPage = 1; // Reiniciar a la primera página
    this.loadOpenLeadsPaginated(); // Recalcular las oportunidades visibles

    // Forzar la detección de cambios para asegurar que la vista se actualice
    this.cdr.detectChanges();

    console.log('Dashboard - Nuevo pageSize:', this.pageSize);
    console.log('Oportunidades visibles:', this.opportunities);
    console.log('Total de elementos:', this.totalElements);
  }

  get totalPages(): number {
    // For now, since we're doing client-side filtering on server-side paginated data,
    // we'll use a simplified approach. In a real implementation, you'd want server-side filtering too.
    return Math.ceil(this.totalElements / this.pageSize);
  }

  get getPageNumbers(): number[] {
    const pages = [];
    const maxPagesToShow = 10; // Limit the number of pages shown
    const totalPages = this.totalPages;
    
    if (totalPages <= maxPagesToShow) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Show pages around current page
      const start = Math.max(1, this.currentPage - 5);
      const end = Math.min(totalPages, this.currentPage + 4);
      
      for (let i = start; i <= end; i++) {
        pages.push(i);
      }
    }
    
    return pages;
  }

  // Helper methods
  // Helper function to handle null or undefined values
  formatValue(value: any): string {
    return value === null || value === undefined ? 'No disponible' : value;
  }

  // Update getAccountName to use formatValue
  getAccountName(accountId: number): string {
    const account = this.accounts.find(a => a.id === accountId);
    return this.formatValue(account ? account.name : null);
  }

  getStageLabel(stage: OpportunityStage): string {
    const option = this.stageFilterOptions.find(opt => opt.value === stage);
    return option ? option.label : stage;
  }

  getStageClass(stage: OpportunityStage): string {
    switch (stage) {
      case OpportunityStage.PREPARATION:
        return 'badge bg-secondary';
      case OpportunityStage.PRESENTATION:
        return 'badge bg-info';
      case OpportunityStage.NEGOTIATION:
        return 'badge bg-warning';
      case OpportunityStage.SALE:
        return 'badge bg-success';
      case OpportunityStage.NO_SALE:
        return 'badge bg-danger';
      default:
        return 'badge bg-light';
    }
  }

  // Corrección de errores
  formatCurrency(value: number | undefined): string {
    if (value === undefined || value === null) {
        return 'No disponible';
    }
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(value);
  }

  formatDate(date: string | undefined): string {
    if (!date) return 'No disponible';
    return new Date(date).toLocaleDateString();
  }
}
