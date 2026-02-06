<template>
    <v-container fluid class="pa-6">
        <div class="text-h6 text-sm-h4 font-weight-bold pb-4 d-none d-sm-block">Salary Reports</div>

        <v-card class="elevation-2 mb-4" style="border-top: 4px solid #4caf50">
            <v-card-title class="text-subtitle-1 font-weight-bold">Report Filters</v-card-title>
            <v-card-text class="filters-body">
                <v-row align="center" class="filters-row">
                    <v-col cols="12" sm="6" md="auto" class="filter-col filter-col--type">
                        <v-select
                            v-model="periodType"
                            :items="periodOptions"
                            item-title="title"
                            item-value="value"
                            label="Report Type"
                            density="compact"
                            variant="outlined"
                            hide-details
                            class="modern-field"
                        />
                    </v-col>

                    <v-col v-if="showYear" cols="12" sm="4" md="auto" class="filter-col">
                        <v-select
                            v-model="selectedYear"
                            :items="yearOptions"
                            label="Year"
                            density="compact"
                            variant="outlined"
                            hide-details
                            class="modern-field"
                        />
                    </v-col>

                    <v-col v-if="showMonth" cols="12" sm="4" md="auto" class="filter-col">
                        <v-select
                            v-model="selectedMonth"
                            :items="monthOptions"
                            item-title="title"
                            item-value="value"
                            label="Month"
                            density="compact"
                            variant="outlined"
                            hide-details
                            class="modern-field"
                        />
                    </v-col>

                    <v-col v-if="showWeek" cols="12" sm="4" md="auto" class="filter-col">
                        <v-select
                            v-model="selectedWeek"
                            :items="weekOptions"
                            item-title="title"
                            item-value="value"
                            label="Week"
                            density="compact"
                            variant="outlined"
                            hide-details
                            class="modern-field"
                        />
                    </v-col>

                    <v-col cols="12" sm="6" md="auto" class="ml-auto load-col">
                        <v-btn
                            color="primary"
                            variant="elevated"
                            :loading="loading"
                            :disabled="!canLoad"
                            prepend-icon="mdi-filter"
                            class="load-btn"
                            @click="loadReport"
                        >
                            Load Report
                        </v-btn>
                    </v-col>
                </v-row>

                <v-alert
                    v-if="hasLoaded && reportRangeLabel"
                    type="info"
                    variant="tonal"
                    class="mt-4"
                >
                    {{ reportRangeLabel }}
                </v-alert>
            </v-card-text>
        </v-card>

        <v-card class="elevation-2" style="border-top: 4px solid #2196f3">
            <v-card-title class="d-flex flex-column flex-md-row align-md-center">
                <div class="mb-3 mb-md-0">
                    <div class="text-subtitle-1 font-weight-bold">Salary Report Results</div>
                    <div v-if="hasLoaded && reportRangeLabel" class="text-caption text-medium-emphasis">
                        {{ reportRangeLabel }}
                    </div>
                </div>
                <v-spacer></v-spacer>
                <v-text-field
                    v-model="searchQuery"
                    label="Search employees"
                    prepend-inner-icon="mdi-magnify"
                    density="compact"
                    variant="outlined"
                    hide-details
                    clearable
                    class="modern-field search-field mr-md-4 mb-3 mb-md-0"
                />
                <v-btn
                    color="primary"
                    variant="tonal"
                    prepend-icon="mdi-file-excel"
                    class="export-btn"
                    :disabled="filteredReports.length === 0"
                    @click="exportReport"
                >
                    Export Excel
                </v-btn>
            </v-card-title>

            <v-data-table
                :headers="headers"
                :items="filteredReports"
                :loading="loading"
                item-key="employee_id"
                density="comfortable"
                striped="even"
            >
                <template #item.gross_total="{ item }">
                    {{ formatAmount(item.gross_total) }}
                </template>
                <template #item.epf_total="{ item }">
                    {{ formatAmount(item.epf_total) }}
                </template>
                <template #item.loan_total="{ item }">
                    {{ formatAmount(item.loan_total) }}
                </template>
                <template #item.net_total="{ item }">
                    {{ formatAmount(item.net_total) }}
                </template>
            </v-data-table>
        </v-card>
    </v-container>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useAlertStore } from '@/stores/alert';
import ExcelJS from 'exceljs';

definePageMeta({
    middleware: 'admin-auth',
    requiredPermissions: ['salary_management'],
});

const { $axios } = useNuxtApp();
const alertStore = useAlertStore();

interface SalaryReportRow {
    employee_id: number;
    employee_name: string;
    gross_total: number | string;
    epf_total: number | string;
    loan_total: number | string;
    net_total: number | string;
}

const periodOptions = [
    { title: 'Monthly', value: 'monthly' },
    { title: 'Weekly', value: 'weekly' },
    { title: 'Yearly', value: 'yearly' },
] as const;

const monthOptions = [
    { title: 'January', value: 1 },
    { title: 'February', value: 2 },
    { title: 'March', value: 3 },
    { title: 'April', value: 4 },
    { title: 'May', value: 5 },
    { title: 'June', value: 6 },
    { title: 'July', value: 7 },
    { title: 'August', value: 8 },
    { title: 'September', value: 9 },
    { title: 'October', value: 10 },
    { title: 'November', value: 11 },
    { title: 'December', value: 12 },
] as const;

const weekOptions = [
    { title: '1st Week', value: 1 },
    { title: '2nd Week', value: 2 },
    { title: '3rd Week', value: 3 },
    { title: '4th Week', value: 4 },
] as const;

const currentYear = new Date().getFullYear();
const yearOptions = Array.from({ length: 8 }, (_, index) => currentYear - index);

const periodType = ref<'monthly' | 'weekly' | 'yearly'>('monthly');
const selectedYear = ref<number | null>(currentYear);
const selectedMonth = ref<number | null>(new Date().getMonth() + 1);
const selectedWeek = ref<number | null>(1);

const reports = ref<SalaryReportRow[]>([]);
const loading = ref(false);
const hasLoaded = ref(false);
const searchQuery = ref('');

const showYear = computed(() => periodType.value === 'yearly' || periodType.value === 'monthly' || periodType.value === 'weekly');
const showMonth = computed(() => periodType.value === 'monthly' || periodType.value === 'weekly');
const showWeek = computed(() => periodType.value === 'weekly');

const canLoad = computed(() => {
    if (periodType.value === 'yearly') {
        return !!selectedYear.value;
    }

    if (periodType.value === 'monthly') {
        return !!selectedYear.value && !!selectedMonth.value;
    }

    return !!selectedYear.value && !!selectedMonth.value && !!selectedWeek.value;
});

const reportRangeLabel = computed(() => {
    if (!canLoad.value) return '';

    if (periodType.value === 'yearly') {
        return `Report for ${selectedYear.value}`;
    }

    const { start, end } = getSelectedDateRange();
    return `Report for ${start} to ${end}`;
});

const filteredReports = computed(() => {
    if (!searchQuery.value) return reports.value;
    const query = searchQuery.value.toLowerCase();

    return reports.value.filter((row) => {
        const payload = [
            row.employee_id,
            row.employee_name,
            row.gross_total,
            row.epf_total,
            row.loan_total,
            row.net_total,
        ]
            .join(' ')
            .toLowerCase();

        return payload.includes(query);
    });
});

const headers = [
    { title: 'Employee ID', key: 'employee_id', sortable: true },
    { title: 'Employee', key: 'employee_name', sortable: true },
    { title: 'Gross Total', key: 'gross_total', sortable: true, align: 'end' },
    { title: 'EPF Total', key: 'epf_total', sortable: true, align: 'end' },
    { title: 'Loan Total', key: 'loan_total', sortable: true, align: 'end' },
    { title: 'Net Total', key: 'net_total', sortable: true, align: 'end' },
] as const;

watch(periodType, (value) => {
    if (value === 'yearly') {
        selectedMonth.value = new Date().getMonth() + 1;
        selectedWeek.value = 1;
    }

    if (value === 'monthly') {
        selectedWeek.value = 1;
    }
});

async function loadReport() {
    if (!canLoad.value) {
        alertStore.showWarningAlert('Please select a valid period');
        return;
    }

    loading.value = true;

    try {
        let response;

        if (periodType.value === 'yearly') {
            response = await $axios.get(`/salary/summary/yearly?year=${selectedYear.value}`);
        } else if (periodType.value === 'monthly') {
            response = await $axios.get(
                `/salary/summary/monthly?year=${selectedYear.value}&month=${selectedMonth.value}`
            );
        } else {
            const { start, end } = getSelectedDateRange();
            response = await $axios.get(`/salary/summary/weekly?start_date=${start}&end_date=${end}`);
        }

        reports.value = response.data || [];
        hasLoaded.value = true;
    } catch (error: any) {
        console.error('Failed to load salary reports:', error);
        alertStore.showErrorAlert('Failed to load salary reports');
        reports.value = [];
    } finally {
        loading.value = false;
    }
}

async function exportReport() {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Salary Report');

    const rows = filteredReports.value.map((row) => [
        row.employee_id,
        row.employee_name,
        row.gross_total,
        row.epf_total,
        row.loan_total,
        row.net_total,
    ]);

    worksheet.addRow(['Employee ID', 'Employee', 'Gross Total', 'EPF Total', 'Loan Total', 'Net Total']);
    rows.forEach((row) => worksheet.addRow(row));

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    const fileLabel = reportRangeLabel.value
        ? reportRangeLabel.value.toLowerCase().replace(/[^a-z0-9]+/g, '_')
        : 'salary_report';

    link.href = url;
    link.download = `${fileLabel}.xlsx`;
    document.body.appendChild(link);
    link.click();

    setTimeout(() => {
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
    }, 0);
}

function getSelectedDateRange() {
    const year = selectedYear.value || currentYear;
    const month = selectedMonth.value || 1;

    if (periodType.value === 'monthly') {
        return getMonthlyRange(year, month);
    }

    if (periodType.value === 'weekly') {
        return getWeeklyRange(year, month, selectedWeek.value || 1);
    }

    return {
        start: `${year}-01-01`,
        end: `${year}-12-31`,
    };
}

function getMonthlyRange(year: number, month: number) {
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0);
    return { start: formatDate(start), end: formatDate(end) };
}

function getWeeklyRange(year: number, month: number, week: number) {
    const lastDay = new Date(year, month, 0).getDate();
    const startDay = 1 + (week - 1) * 7;
    const endDay = week === 4 ? lastDay : Math.min(startDay + 6, lastDay);

    return {
        start: formatDate(new Date(year, month - 1, startDay)),
        end: formatDate(new Date(year, month - 1, endDay)),
    };
}

function formatDate(date: Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function formatAmount(value: number | string | null): string {
    if (value === null || value === undefined || value === '') return '—';
    const amount = typeof value === 'string' ? Number(value) : value;

    if (Number.isNaN(amount)) {
        return String(value);
    }

    return new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount);
}
</script>

<style scoped>
.filters-row {
    flex-wrap: nowrap;
    gap: 12px;
}

.filter-col {
    flex: 0 0 320px;
    max-width: 320px;
}

.filter-col--type {
    flex-basis: 260px;
    max-width: 260px;
}

.load-col {
    display: flex;
    justify-content: flex-end;
}

.load-btn {
    height: 42px;
    font-weight: 600;
    letter-spacing: 0.4px;
    text-transform: uppercase;
}

.modern-field :deep(.v-field) {
    background: #f8fafc;
    border-radius: 12px;
    box-shadow: 0 6px 16px rgba(15, 23, 42, 0.08);
}

.modern-field :deep(.v-field__outline) {
    --v-field-border-opacity: 0.08;
}

.modern-field :deep(.v-field--focused) {
    box-shadow: 0 10px 20px rgba(15, 23, 42, 0.12);
}

.search-field {
    min-width: 240px;
    max-width: 450px;
}

.export-btn {
    height: 42px;
    font-weight: 600;
}

@media (max-width: 1260px) {
    .filters-row {
        flex-wrap: wrap;
    }

    .filter-col,
    .filter-col--type,
    .load-col {
        max-width: 100%;
        flex: 1 1 220px;
    }

    .load-col {
        justify-content: flex-start;
    }
}
.filters-body {
    padding-top: 20px;
}

@media (max-width: 960px) {
    .search-field {
        min-width: 100%;
    }
}
</style>
