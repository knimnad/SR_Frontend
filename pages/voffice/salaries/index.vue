<template>
    <v-container fluid class="pa-6">
        <div class="text-h6 text-sm-h4 font-weight-bold pb-4 d-none d-sm-block">Salary Management</div>

        <!-- Filters -->
        <v-row class="mb-4" align="start">


            <!-- Date Selection based on period type -->
            <v-col>
            <v-row justify="end">
                    <v-text-field class="mx-4" v-model="dateRange.start" type="date" label="Start Date" density="comfortable"
                        @update:model-value="onPeriodChange" />
                    <v-text-field class="mx-4" v-model="dateRange.end" type="date" label="End Date" density="comfortable"
                        @update:model-value="onPeriodChange" :min="dateRange.start" />
        
                    <v-btn 
                        class="mx-md-4 px-4 py-2 text-none" 
                        color="red" 
                        variant="tonal"
                        :block="$vuetify.display.xs" 
                        height="auto"
                        :loading="calculating" 
                        prepend-icon="mdi-calculator" 
                        @click="calculateSalaries"
                    >
                        <div class="d-flex flex-column align-start ml-2" style="line-height: 1.1;">
                            <span class="text-body-2 text-sm-subtitle-2 font-weight-bold">
                            CALCULATE FINAL SALARIES
                            </span>
                            
                            <span class="text-caption d-none d-sm-flex" style="opacity: 0.9;">
                            with Loan Deductions
                            </span>
                        </div>
                    </v-btn>
            </v-row>
            </v-col>

        </v-row>

        <!-- Calculated Salary Info Alert -->
        <v-alert
            v-if="isSalaryCalculated"
            type="success"
            variant="tonal"
            class="mb-4"
            prominent
            border="start"
        >
            <v-row align="center">
                <v-col class="grow">
                    <div class="text-subtitle-1 font-weight-medium">
                        Salaries Calculated Successfully
                    </div>
                    <div class="text-body-2 mt-1">
                        The data below shows the calculated salaries for the period <strong>{{ dateRange.start }}</strong> to <strong>{{ dateRange.end }}</strong>.
                        Loan deductions have been applied and records have been saved to the database.
                    </div>
                </v-col>
            </v-row>
        </v-alert>

        <v-card class="elevation-2" style="border-top: 4px solid #4caf50">
            <v-data-table striped="even" :headers="headers" :items="salaries" :loading="loading" item-key="id" density="comfortable">
                <template #item.basic_amount="{ item }">
                    {{ formatAmount(item.basic_amount) }}
                </template>

                <template #item.gross_earnings="{ item }">
                    {{ formatAmount(item.gross_earnings) }}
                </template>

                <template #item.loan_deduction="{ item }">
                    {{ formatAmount(item.loan_deduction) }}
                </template>


                <template #item.epf_deduction="{ item }">
                    {{ formatAmount(item.epf_deduction) }}
                </template>
                <template #item.employer_epf="{ item }">
                    <span class="employer-contrib-cell">{{ formatAmount(getEmployerEPF(item.epf_deduction)) }}</span>
                </template>
                <template #item.employer_etf="{ item }">
                    <span class="employer-contrib-cell">{{ formatAmount(getEmployerETF(item.epf_deduction)) }}</span>
                </template>
                <template #item.net_pay="{ item }">
                    {{ formatAmount(item.net_pay) }}
                </template>
            </v-data-table>
        </v-card>

        <!-- Summary of Salary Calculations by Date -->
        <v-row class="mb-2" align="center">

            <div class="text-h6 font-weight-bold pt-8 pb-4">Detailed Summary of Salary Calculations</div>
            
            <!-- Export Buttons -->
            <v-col>
                <v-row class="mt-2" justify="end">
                    <v-btn color="primary" variant="elevated" @click="exportTableToExcel('summary')">
                        Export Calculated Salaries
                    </v-btn>
                    <v-btn color="primary" variant="tonal" class="ml-4" @click="exportTableToExcel('detailed')">
                        Export Detailed Summary
                    </v-btn>
                </v-row>
            </v-col>
        </v-row>

        <v-card class="elevation-2" style="border-top: 4px solid #2196f3">
            <v-data-table striped="even" :headers="dynamicHeaders" :items="detailedSalaries" :loading="loading" item-key="employee_id" density="comfortable">
                <template v-for="(date, index) in dateColumns" :key="index" v-slot:[`item.date_${date}`]="{ item }">
                    {{ formatAmount((item as any)[`date_${date}`]) }}
                </template>

                <template #item.total="{ item }">
                    {{ formatAmount((item as any).total) }}
                </template>

                <template #item.loan_deduction="{ item }">
                    {{ formatAmount(item.loan_deduction) }}
                </template>

                <template #item.epf_deduction="{ item }">
                    {{ formatAmount(item.epf_deduction) }}
                </template>

                <template #item.employer_epf="{ item }">
                    <span class="employer-contrib-cell">{{ formatAmount(getEmployerEPF(item.epf_deduction)) }}</span>
                </template>

                <template #item.employer_etf="{ item }">
                    <span class="employer-contrib-cell">{{ formatAmount(getEmployerETF(item.epf_deduction)) }}</span>
                </template>

                <template #item.final_salary="{ item }">
                    {{ formatAmount((item as any).final_salary) }}
                </template>
            </v-data-table>
        </v-card>

        <!-- Overlap Warning Dialog -->
        <v-dialog v-model="showOverlapDialog" max-width="600" persistent>
            <v-card>
                <v-card-title class="text-h5 bg-warning">
                    <v-icon icon="mdi-alert" class="mr-2"></v-icon>
                    Overlapping Salary Period Found!
                </v-card-title>
                
                <v-card-text class="pt-4">
                    <v-alert type="warning" variant="tonal" class="mb-4">
                        A salary record already exists for a period that overlaps with your selection.
                    </v-alert>
                    
                    <div class="mb-3">
                        <strong>Existing Period:</strong>
                        <div class="text-body-1 ml-4">{{ overlapDialogContent.existingPeriod }}</div>
                    </div>
                    
                    <div class="mb-4">
                        <strong>Selected Period:</strong>
                        <div class="text-body-1 ml-4">{{ overlapDialogContent.selectedPeriod }}</div>
                    </div>
                    
                    <v-alert type="info" variant="tonal">
                        To calculate salaries for the new period, the existing overlapping records must be deleted first.
                    </v-alert>
                    
                    <div class="mt-4 text-body-2 text-medium-emphasis">
                        Do you want to delete the overlapping records and proceed with the calculation?
                    </div>
                </v-card-text>
                
                <v-card-actions>
                    <v-spacer></v-spacer>
                    <v-btn color="grey" variant="text" @click="handleOverlapCancel">
                        Cancel
                    </v-btn>
                    <v-btn color="error" variant="elevated" @click="handleOverlapConfirm">
                        Delete & Proceed
                    </v-btn>
                </v-card-actions>
            </v-card>
        </v-dialog>
    </v-container>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useAuth } from '@/composables/useAuth';
import { useAlertStore } from '@/stores/alert';
import { useLoadingStore } from '@/stores/loading';
import { useSalaryFiltersStore } from '@/stores/salaryFilters';
import ExcelJS from 'exceljs';

definePageMeta({
    middleware: 'admin-auth',
    requiredPermissions: ['salary_management'],
});

const { $axios } = useNuxtApp();
const alertStore = useAlertStore();
const loadingStore = useLoadingStore();
const salaryFiltersStore = useSalaryFiltersStore();
const { hasPermission } = useAuth();

interface Salary {
    id: number | string; // can be numeric id or composite key for aggregated rows
    employee_id: number;
    salary_week_start: Date | string; // aggregated rows use selected start date
    salary_week_end: Date | string; // aggregated rows use selected end date
    basic_amount: number | null;
    gross_earnings: number;
    epf_deduction: number | null;
    loan_deduction: number | null;
    net_pay: number;
    status: 'open' | 'closed';
    computed_at: number;
    created_at: number;
    updated_at: number;
    employee?: Employee;
    employee_name?: string;
    [key: string]: any; // Allow dynamic properties like 'total', 'date_YYYY-MM-DD', etc.
}

interface Employee {
    id: number;
    fname: string;
    lname?: string;
}

const loading = ref(false);
const calculating = ref(false);
const uiDate = ref(new Date().toISOString().slice(0, 7)); // YYYY-MM format
const salaries = ref<Salary[]>([]);
const detailedSalaries = ref<Salary[]>([]); // Individual day records for detail table
const employees = ref<Employee[]>([]);
const isSalaryCalculated = ref(false); // Track if salary has been calculated for this period

// Overlap warning dialog
const showOverlapDialog = ref(false);
const overlapDialogContent = ref({
    existingPeriod: '',
    selectedPeriod: '',
    allSalaries: [] as any[],
    startDate: null as Date | null,
    endDate: null as Date | null
});

// Date range for week/custom selection - using store for persistence
const dateRange = computed({
    get: () => salaryFiltersStore.dateRange,
    set: (value) => salaryFiltersStore.setDateRange(value.start, value.end)
});

// Set default date range to last week (Monday to Sunday)
onMounted(async () => {
    // Initialize store with default values if not already set
    salaryFiltersStore.initializeIfNeeded();

    // Ensure employees are loaded before loading preview
    await loadEmployees();
    await loadSalaryPreview(); // Load preview data on mount
    await fetchEpfRates();
});

const headers = [
    { title: 'Employee', key: 'employee_name', sortable: true },
    { title: 'Daily Basic', key: 'basic_amount', sortable: true, align: 'end' },
    { title: 'Gross Earnings', key: 'gross_earnings', sortable: true, align: 'end' },
    { title: 'Loan Ded', key: 'loan_deduction', sortable: true, align: 'end' },
    { title: 'EPF', key: 'epf_deduction', sortable: true, align: 'end' },
    { title: 'Employer EPF', key: 'employer_epf', sortable: false, align: 'end' },
    { title: 'Employer ETF', key: 'employer_etf', sortable: false, align: 'end' },
    { title: 'Net Pay', key: 'net_pay', sortable: true, align: 'end' },
] as const;

// Generate date columns based on the selected date range
const dateColumns = computed(() => {
    if (!dateRange.value.start || !dateRange.value.end) return [];
    
    const dates: string[] = [];
    const start = new Date(dateRange.value.start);
    const end = new Date(dateRange.value.end);
    
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        dates.push(d.toISOString().slice(0, 10));
    }
    
    return dates;
});

// Dynamic headers for the detail table with date columns
const dynamicHeaders = computed(() => {
    const headers: any[] = [
        { title: 'Employee', key: 'employee_name', sortable: true },
    ];
    
    // Add a column for each date
    dateColumns.value.forEach(date => {
        headers.push({
            title: new Date(date).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit' }),
            key: `date_${date}`,
            sortable: false,
            align: 'end'
        });
    });
    
    // Add summary columns
    headers.push(
        { title: 'Total', key: 'total', sortable: true, align: 'end' },
        { title: 'Loan Ded', key: 'loan_deduction', sortable: true, align: 'end' },
        { title: 'EPF', key: 'epf_deduction', sortable: true, align: 'end' },
        { title: 'Employer EPF', key: 'employer_epf', sortable: false, align: 'end' },
        { title: 'Employer ETF', key: 'employer_etf', sortable: false, align: 'end' },
        { title: 'Final Salary', key: 'final_salary', sortable: true, align: 'end' }
    );
    
    return headers;
});

// Format helpers
function formatAmount(value: number | null): string {
    if (value === null) return '—';
    return new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(value);
}

function formatDate(dateInput: string | Date): string {
    const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
}

function formatDateTime(timestamp: number): string {
    return new Date(timestamp * 1000).toLocaleString('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
    });
}

function employeeName(id: number): string {
    const emp = employees.value.find(e => e.id === id);
    if (!emp) return `Employee ${id}`;
    return `${emp.fname} ${emp.lname || ''}`.trim();
}

// Data loading
async function loadEmployees() {
    try {
        const response = await $axios.get('/employee/all?skip=0&limit=100000');
        employees.value = response.data || [];
    } catch (error : any) {
        if(error.response?.status === 404){
            alertStore.showInfoAlert('No Employees to calculate salary. Please add Employees first');
        }
        else {
            alertStore.showErrorAlert('Failed to load employees');
        }

    }
}
// Load preview data using the new preview API (without creating database records)
// Calls the API for each day separately to get proper daily breakdown
async function loadSalaryPreview() {
    loading.value = true;
    try {
        loadingStore.start();

        const startDate = new Date(dateRange.value.start);
        const endDate = new Date(dateRange.value.end);

        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
            throw new Error('Invalid date range');
        }

        console.log(`Loading salary preview for: ${dateRange.value.start} to ${dateRange.value.end}`);
        
        const allPreviewData: any[] = [];

        // Call the preview API for each day separately
        for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
            const dayStr = d.toISOString().slice(0, 10);
            
            try {
                // Call preview API for this single day
                const resp = await $axios.get(`/salary/calculate/preview?start_date=${dayStr}&end_date=${dayStr}`);
                const dayData = resp.data || [];
                
                // Add the date to each record for proper grouping
                dayData.forEach((record: any) => {
                    record.record_date = dayStr;
                });
                
                allPreviewData.push(...dayData);
                console.log(`Preview data for ${dayStr}: ${dayData.length} records`);
            } catch (dayErr: any) {
                console.error('Failed to load preview for', dayStr, dayErr);
            }
        }

        console.log(`Total Preview API Response: ${allPreviewData.length} records fetched`);

        // Process preview data - aggregate by employee for summary table
        const groupedMap = new Map<number, any>();

        for (const record of allPreviewData) {
            const empId = record.employee_id;
            if (!groupedMap.has(empId)) {
                // Initialize aggregated record for this employee
                groupedMap.set(empId, {
                    id: `preview_${empId}`,
                    employee_id: empId,
                    salary_week_start: dateRange.value.start,
                    salary_week_end: dateRange.value.end,
                    basic_amount: record.basic_amount || 0,
                    gross_earnings: 0,
                    epf_deduction: 0,
                    loan_deduction: 0, // Preview doesn't include loan deductions
                    net_pay: 0,
                    status: 'open',
                    computed_at: Date.now() / 1000,
                    created_at: Date.now() / 1000,
                    updated_at: Date.now() / 1000,
                });
            }

            const agg = groupedMap.get(empId);
            agg.gross_earnings += record.gross_earnings || 0;
            agg.epf_deduction += record.epf_deduction || 0;
            agg.net_pay += record.net_pay_before_loan || 0; // Preview uses net_pay_before_loan
        }

        salaries.value = Array.from(groupedMap.values()).map((s: any) => ({
            ...s,
            employee_name: employeeName(s.employee_id),
        }));

        // Create pivot table structure: one row per employee with columns for each date
        const pivotMap = new Map<number, any>();
        
        for (const record of allPreviewData) {
            const empId = record.employee_id;
            const recordDate = record.record_date; // Use the date we added
            
            if (!pivotMap.has(empId)) {
                pivotMap.set(empId, {
                    employee_id: empId,
                    employee_name: employeeName(empId),
                    total: 0,
                    loan_deduction: 0, // Preview doesn't include loan deductions
                    epf_deduction: 0,
                    final_salary: 0,
                });
            }
            
            const pivotRow = pivotMap.get(empId);
            // Add gross_earnings for this date as a column
            pivotRow[`date_${recordDate}`] = record.gross_earnings || 0;
            pivotRow.total += record.gross_earnings || 0;
            pivotRow.epf_deduction += record.epf_deduction || 0;
            pivotRow.final_salary += record.net_pay_before_loan || 0;
        }
        
        detailedSalaries.value = Array.from(pivotMap.values());

        console.log('Preview Salaries:', salaries.value);
        console.log('Preview Detailed Salaries (Pivot):', detailedSalaries.value);
        
        // Reset calculated flag when showing preview
        isSalaryCalculated.value = false;

    } catch (error: any) {
        if (error?.response?.status !== 404) {
            alertStore.showErrorAlert('Failed to load salary preview');
        }
        salaries.value = [];
        detailedSalaries.value = [];
    } finally {
        loadingStore.stop();
        loading.value = false;
    }
}

// Load actual calculated salaries from database (after Calculate Salaries button is pressed)
// These are the period records created by the bulk API (one record per employee per period)
async function loadCalculatedSalaries() {
    loading.value = true;
    try {
        loadingStore.start();

        const payload = {
            start_date: dateRange.value.start,
            end_date: dateRange.value.end
        };

        console.log(`Loading calculated salaries for: ${payload.start_date} to ${payload.end_date}`);
        
        // Fetch calculated salary records for this period
        const resp = await $axios.get(`/salary/?start_date=${payload.start_date}&end_date=${payload.end_date}&limit=10000`);

        const rawData = resp.data || [];

        console.log(`Calculated Salaries API Response: ${rawData.length} records fetched`);

        // Display records directly without aggregation (one record per employee per period)
        salaries.value = rawData.map((s: any) => ({
            ...s,
            employee_name: employeeName(s.employee_id),
        }));

        // Now update the detailed salaries table with preview data + loan deduction from calculated salaries
        await loadDetailedSalariesWithLoanDeduction();

        console.log('Calculated Salaries:', salaries.value);
        
        // Set flag to indicate salaries have been calculated
        isSalaryCalculated.value = true;

    } catch (error: any) {
        if (error?.response?.status !== 404) {
            alertStore.showErrorAlert('Failed to load calculated salaries');
        }
        salaries.value = [];
    } finally {
        loadingStore.stop();
        loading.value = false;
    }
}

// Load detailed salaries table: preview data for each day + loan deduction from calculated salaries
async function loadDetailedSalariesWithLoanDeduction() {
    try {
        const startDate = new Date(dateRange.value.start);
        const endDate = new Date(dateRange.value.end);

        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
            return;
        }

        const allPreviewData: any[] = [];

        // Call the preview API for each day separately
        for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
            const dayStr = d.toISOString().slice(0, 10);
            
            try {
                const resp = await $axios.get(`/salary/calculate/preview?start_date=${dayStr}&end_date=${dayStr}`);
                const dayData = resp.data || [];
                
                dayData.forEach((record: any) => {
                    record.record_date = dayStr;
                });
                
                allPreviewData.push(...dayData);
            } catch (dayErr: any) {
                console.error('Failed to load preview for', dayStr, dayErr);
            }
        }

        // Create pivot table structure
        const pivotMap = new Map<number, any>();
        
        for (const record of allPreviewData) {
            const empId = record.employee_id;
            const recordDate = record.record_date;
            
            if (!pivotMap.has(empId)) {
                // Find loan deduction from calculated salaries for this employee
                const calculatedSalary = salaries.value.find((s: any) => s.employee_id === empId);
                
                pivotMap.set(empId, {
                    employee_id: empId,
                    employee_name: employeeName(empId),
                    total: 0,
                    loan_deduction: calculatedSalary?.loan_deduction || 0, // Get from calculated salary
                    epf_deduction: 0,
                    final_salary: 0,
                });
            }
            
            const pivotRow = pivotMap.get(empId);
            pivotRow[`date_${recordDate}`] = record.gross_earnings || 0;
            pivotRow.total += record.gross_earnings || 0;
            pivotRow.epf_deduction += record.epf_deduction || 0;
        }
        
        // Calculate final salary: total - loan_deduction - epf_deduction
        for (const pivotRow of pivotMap.values()) {
            pivotRow.final_salary = pivotRow.total - pivotRow.loan_deduction - pivotRow.epf_deduction;
        }
        
        detailedSalaries.value = Array.from(pivotMap.values());

        console.log('Detailed Salaries with Loan Deduction:', detailedSalaries.value);

    } catch (error: any) {
        console.error('Failed to load detailed salaries:', error);
    }
}

// Check if there are existing salary records that overlap with the selected date range
async function checkOverlappingPeriods(): Promise<boolean> {
    try {
        const startDate = new Date(dateRange.value.start);
        const endDate = new Date(dateRange.value.end);

        // Fetch existing salary records
        const resp = await $axios.get(`/salary/?skip=0&limit=10000`);
        const allSalaries = resp.data || [];

        // Check for overlapping periods
        for (const salary of allSalaries) {
            const existingStart = new Date(salary.salary_week_start);
            const existingEnd = new Date(salary.salary_week_end);

            // Check if dates overlap
            const hasOverlap = (
                (startDate >= existingStart && startDate <= existingEnd) ||
                (endDate >= existingStart && endDate <= existingEnd) ||
                (startDate <= existingStart && endDate >= existingEnd)
            );

            if (hasOverlap) {
                // Check if it's the exact same period (allow recalculation)
                const isSamePeriod = (
                    startDate.getTime() === existingStart.getTime() &&
                    endDate.getTime() === existingEnd.getTime()
                );

                if (isSamePeriod) {
                    return true; // Allow recalculation of same period
                }

                // Found overlapping but different period - show dialog
                overlapDialogContent.value = {
                    existingPeriod: `${salary.salary_week_start} to ${salary.salary_week_end}`,
                    selectedPeriod: `${dateRange.value.start} to ${dateRange.value.end}`,
                    allSalaries: allSalaries,
                    startDate: startDate,
                    endDate: endDate
                };
                showOverlapDialog.value = true;
                
                // Return a promise that will be resolved by dialog actions
                return new Promise((resolve) => {
                    // Store resolve function for dialog actions to call
                    (window as any)._overlapDialogResolve = resolve;
                });
            }
        }

        return true; // No overlaps found, proceed
    } catch (error: any) {
        console.error('Error checking overlapping periods:', error);
        return true; // On error, allow to proceed
    }
}

// Handle overlap dialog confirmation
async function handleOverlapConfirm() {
    showOverlapDialog.value = false;
    try {
        await deleteOverlappingRecords(
            overlapDialogContent.value.allSalaries,
            overlapDialogContent.value.startDate!,
            overlapDialogContent.value.endDate!
        );
        // Resolve the promise with true to proceed
        if ((window as any)._overlapDialogResolve) {
            (window as any)._overlapDialogResolve(true);
        }
    } catch (error) {
        alertStore.showErrorAlert('Failed to delete overlapping records');
        if ((window as any)._overlapDialogResolve) {
            (window as any)._overlapDialogResolve(false);
        }
    }
}

// Handle overlap dialog cancellation
function handleOverlapCancel() {
    showOverlapDialog.value = false;
    // Resolve the promise with false to cancel
    if ((window as any)._overlapDialogResolve) {
        (window as any)._overlapDialogResolve(false);
    }
}

// Delete salary records that overlap with the given date range
// and restore loan deductions back to employee loans for accuracy
async function deleteOverlappingRecords(allSalaries: any[], startDate: Date, endDate: Date) {
    try {
        const loansToUpdate = new Map<number, number>(); // employee_id -> total_loan_deduction

        // First pass: collect all loan deductions to restore
        for (const salary of allSalaries) {
            const existingStart = new Date(salary.salary_week_start);
            const existingEnd = new Date(salary.salary_week_end);

            const hasOverlap = (
                (startDate >= existingStart && startDate <= existingEnd) ||
                (endDate >= existingStart && endDate <= existingEnd) ||
                (startDate <= existingStart && endDate >= existingEnd)
            );

            if (hasOverlap && salary.loan_deduction && salary.loan_deduction > 0) {
                const empId = salary.employee_id;
                const currentTotal = loansToUpdate.get(empId) || 0;
                loansToUpdate.set(empId, currentTotal + salary.loan_deduction);
            }
        }

        // Restore loan deductions to employee loans
        if (loansToUpdate.size > 0) {
            console.log('Restoring loan deductions:', loansToUpdate);
            
            for (const [empId, totalDeduction] of loansToUpdate.entries()) {
                try {
                    // Fetch active loans for this employee
                    const loansResp = await $axios.get(`/employee-loans/?skip=0&limit=100&employee_id=${empId}&status=ACTIVE`);
                    const activeLoans = loansResp.data || [];

                    if (activeLoans.length > 0) {
                        // Find the most recent active loan
                        const loan = activeLoans.sort((a: any, b: any) => b.created_at - a.created_at)[0];
                        
                        // Calculate new remaining balance
                        const currentBalance = loan.remaining_balance || 0;
                        const newBalance = currentBalance + totalDeduction;

                        // Update the loan's remaining balance
                        await $axios.put(`/employee-loans/${loan.id}`, {
                            remaining_balance: newBalance,
                            notes: `Restored ${totalDeduction.toFixed(2)} from deleted salary record (${startDate.toISOString().slice(0, 10)} to ${endDate.toISOString().slice(0, 10)})`
                        });

                        console.log(`Restored ${totalDeduction} to employee ${empId} loan ${loan.id}. New balance: ${newBalance}`);
                        alertStore.showInfoAlert(`Loan deduction of ${formatAmount(totalDeduction)} restored for employee ID ${empId}`);
                    }
                } catch (loanErr: any) {
                    console.error(`Failed to restore loan for employee ${empId}:`, loanErr);
                    // Continue with deletion even if loan restoration fails
                }
            }
        }

        // Second pass: delete the overlapping salary records
        for (const salary of allSalaries) {
            const existingStart = new Date(salary.salary_week_start);
            const existingEnd = new Date(salary.salary_week_end);

            const hasOverlap = (
                (startDate >= existingStart && startDate <= existingEnd) ||
                (endDate >= existingStart && endDate <= existingEnd) ||
                (startDate <= existingStart && endDate >= existingEnd)
            );

            if (hasOverlap) {
                await $axios.delete(`/salary/${salary.id}`);
                console.log(`Deleted overlapping salary record: ${salary.id} (Employee: ${salary.employee_id}, Loan Deduction: ${salary.loan_deduction || 0})`);
            }
        }

        if (loansToUpdate.size > 0) {
            alertStore.showSuccessAlert(`Deleted overlapping records and restored loan deductions for ${loansToUpdate.size} employee(s)`);
        }
    } catch (error: any) {
        console.error('Error deleting overlapping records:', error);
        throw error;
    }
}

async function calculateSalaries(showSuccess = true) {
    calculating.value = true;
    try {
        loadingStore.start();

        const startDate = new Date(dateRange.value.start);
        const endDate = new Date(dateRange.value.end);

        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
            throw new Error('Invalid date range');
        }

        // Check for overlapping periods before calculation
        const canProceed = await checkOverlappingPeriods();
        if (!canProceed) {
            alertStore.showInfoAlert('Salary calculation cancelled');
            return;
        }

        // Call bulk API once for the entire period
        const payload = {
            start_date: dateRange.value.start,
            end_date: dateRange.value.end,
        };

        console.log('Calculating salaries for period:', payload);

        const resp = await $axios.post('/salary/bulk', payload);
        const data = resp.data || [];

        console.log('Salary calculation response:', data);

        // Load the calculated salaries
        await loadCalculatedSalaries();

        if (showSuccess) {
            alertStore.showSuccessAlert('Salaries calculated successfully');
        }

    } catch (error: any) {
        alertStore.showErrorAlert(
            'Failed to calculate salaries',
            error?.response?.data?.detail || error?.message || 'Please try again'
        );
    } finally {
        loadingStore.stop();
        calculating.value = false;
    }
}

function onPeriodChange(newValue: string) {
    uiDate.value = newValue;
    // Date range is already updated through v-model binding to the computed property
    // which updates the store automatically
    loadSalaryPreview(); // Load preview when date changes
}

// EPF rates
const epfRates = ref<{ epf_rate_employee: number; epf_rate_employer: number } | null>(null);

async function fetchEpfRates() {
    try {
        const resp = await $axios.get('/epf/active');
        epfRates.value = {
            epf_rate_employee: resp.data.epf_rate_employee,
            epf_rate_employer: resp.data.epf_rate_employer,
        };
    } catch (e) {
        Error('Failed to fetch EPF rates, using default rates');
        // epfRates.value = { epf_rate_employee: 8, epf_rate_employer: 12 };
    }
}

function getEmployerEPF(employeeEPF: number | null): number | null {
    if (employeeEPF === null || !epfRates.value) return null;
    return (employeeEPF * epfRates.value.epf_rate_employer) / epfRates.value.epf_rate_employee;
}

function getEmployerETF(employeeEPF: number | null): number | null {
    if (employeeEPF === null || !epfRates.value) return null;
    return (employeeEPF * 3) / epfRates.value.epf_rate_employee;
}

async function exportTableToExcel(tableType: 'summary' | 'detailed') {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(tableType === 'summary' ? 'Summary' : 'Detailed');
    let headers = [];
    let data = [];
    if (tableType === 'summary') {
        headers = [
            'Employee', 'Daily Basic', 'Gross Earnings', 'Loan Ded', 'EPF', 'Employer EPF', 'Employer ETF', 'Net Pay'
        ];
        data = salaries.value.map(item => [
            item.employee_name,
            item.basic_amount,
            item.gross_earnings,
            item.loan_deduction,
            item.epf_deduction,
            getEmployerEPF(item.epf_deduction),
            getEmployerETF(item.epf_deduction),
            item.net_pay
        ]);
    } else {
        headers = [
            'Employee', ...dateColumns.value.map(date => new Date(date).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit' })),
            'Total', 'Loan Ded', 'EPF', 'Employer EPF', 'Employer ETF', 'Final Salary'
        ];
        data = detailedSalaries.value.map(item => [
            item.employee_name,
            ...dateColumns.value.map(date => (item as any)[`date_${date}`]),
            item.total,
            item.loan_deduction,
            item.epf_deduction,
            getEmployerEPF(item.epf_deduction),
            getEmployerETF(item.epf_deduction),
            item.final_salary
        ]);
    }
    worksheet.addRow(headers);
    data.forEach(row => worksheet.addRow(row));
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `salaries_${tableType}_${dateRange.value.start}_to_${dateRange.value.end}.xlsx`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    }, 0);
}
</script>

<style scoped>
@media (max-width: 600px) {
  /* Remove padding from table cells */
  :deep(.v-data-table__td) {
    padding: 0px 4px !important;
    height: 21px !important;
    max-height: 21px !important;
  }

  :deep(.v-data-table__th) {
    padding: 4px 4px !important;
  }

  /* Reduce v-select field height and padding */
  :deep(.v-select .v-field) {
    min-height: 21px !important;
    height: 21px !important;
  }

  :deep(.v-select .v-field__field) {
    height: 21px !important;
    padding-top: 2px !important;
    padding-bottom: 2px !important;
  }

  :deep(.v-select .v-field__input) {
    min-height: 21px !important;
    padding: 2px 4px !important;
  }

  :deep(.v-select .v-field__append-inner) {
    padding-top: 4px !important;
  }

  /* Mobile-specific font sizes */
  :deep(.v-data-table) {
    font-size: 0.65rem;
  }

  :deep(.v-field__input) {
    font-size: 0.65rem;
  }

  :deep(.v-btn) {
    font-size: 0.65rem;
  }

  :deep(.v-chip) {
    font-size: 0.65rem;
  }

  :deep(.v-data-table-header) {
    white-space: nowrap;
  }
}

.employer-contrib-cell {
  background-color: #e3f2fd !important;
  color: #1976d2;
  font-weight: 500;
  border-radius: 4px;
  padding: 2px 6px;
  display: inline-block;
}
</style>
