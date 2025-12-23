import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CompanyService, CreateEnterpriseRequest } from '../../services/company.service';

@Component({
  selector: 'app-register-company',
  templateUrl: './register-company.component.html',
  styleUrls: ['./register-company.component.scss']
})
export class RegisterCompanyComponent implements OnInit {
  companyForm: FormGroup;
  logoFile: File | null = null; // Campo para manejar el archivo de logo
  isLoading = false;
  errorMessage = '';
  successMessage = '';

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private companyService: CompanyService
  ) {
    this.companyForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      address: ['', [Validators.required]],
      website: ['', [Validators.required, Validators.pattern('https?://.+')]],
      logo: [null] // Campo opcional para el logo
    });
    
    // Clear error message when user starts typing a new name
    this.companyForm.get('name')?.valueChanges.subscribe(() => {
      if (this.errorMessage && this.errorMessage.includes('nombre')) {
        this.errorMessage = '';
      }
    });
    
    console.log('Estado inicial del formulario:', this.companyForm.status);
    console.log('Errores iniciales:', this.companyForm.errors);
  }

  ngOnInit() {
    console.log('RegisterCompanyComponent initialized');
  }

  onFileChange(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.logoFile = input.files[0];
    }
  }

  onSubmit() {
    console.log('Estado del formulario al enviar:', this.companyForm.status);
    console.log('Errores del formulario:', this.companyForm.errors);
    if (this.companyForm.valid) {
      this.isLoading = true;
      this.errorMessage = '';
      this.successMessage = '';

      const enterpriseData: CreateEnterpriseRequest = {
        name: this.companyForm.value.name,
        address: this.companyForm.value.address,
        website: this.companyForm.value.website,
        logo: this.logoFile || undefined
      };

      this.companyService.createEnterprise(enterpriseData).subscribe({
        next: (response: any) => {
          this.successMessage = 'Empresa registrada exitosamente';
          this.isLoading = false;
          this.router.navigate(['/company']);
        },
        error: (error: any) => {
          console.error('Error response:', error);
          this.errorMessage = this.getErrorMessage(error);
          this.isLoading = false;
        }
      });
    }
  }

  // Helper method to extract and format error messages
  private getErrorMessage(error: any): string {
    console.log('Processing error:', error);
    
    // Check if error has a specific structure
    if (error?.error) {
      // Case 1: Direct error message in error.error
      if (typeof error.error === 'string') {
        if (error.error.includes('Enterprise with the same name already exists')) {
          return 'Ya existe una empresa con este nombre. Por favor, elija un nombre diferente.';
        }
        return error.error;
      }
      
      // Case 2: Error object with message property
      if (error.error?.message) {
        if (error.error.message.includes('Enterprise with the same name already exists')) {
          return 'Ya existe una empresa con este nombre. Por favor, elija un nombre diferente.';
        }
        return error.error.message;
      }
      
      // Case 3: Error object with error property
      if (error.error?.error) {
        if (error.error.error.includes('Enterprise with the same name already exists')) {
          return 'Ya existe una empresa con este nombre. Por favor, elija un nombre diferente.';
        }
        return error.error.error;
      }
    }
    
    // Case 4: Direct message property
    if (error?.message) {
      if (error.message.includes('Enterprise with the same name already exists')) {
        return 'Ya existe una empresa con este nombre. Por favor, elija un nombre diferente.';
      }
      return error.message;
    }
    
    // Case 5: Status-based messages
    if (error?.status) {
      switch (error.status) {
        case 409:
          return 'Ya existe una empresa con este nombre. Por favor, elija un nombre diferente.';
        case 400:
          return 'Los datos proporcionados no son válidos. Por favor, revise la información.';
        case 500:
          return 'Error interno del servidor. Por favor, intente nuevamente más tarde.';
        default:
          return `Error ${error.status}: ${error.statusText || 'Error desconocido'}`;
      }
    }
    
    // Default fallback
    return 'Error al registrar la empresa. Por favor, intente nuevamente.';
  }

  // Form getters for validation
  get name() { return this.companyForm.get('name'); }
  get address() { return this.companyForm.get('address'); }
  get website() { return this.companyForm.get('website'); }
}
