import { defineStore } from 'pinia';

interface DateRange {
    start: string;
    end: string;
}

function getDefaultDateRange() {
    const today = new Date();
    const monday = new Date(today);
    monday.setDate(today.getDate() - today.getDay() + 1 - 7); // Last week's Monday
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6); // Last week's Sunday

    return {
        start: monday.toISOString().slice(0, 10),
        end: sunday.toISOString().slice(0, 10)
    };
}

export const useSalaryFiltersStore = defineStore('salaryFilters', {
    state: () => ({
        dateRange: {
            start: '',
            end: ''
        } as DateRange,
        isInitialized: false
    }),

    actions: {
        setDateRange(start: string, end: string) {
            this.dateRange.start = start;
            this.dateRange.end = end;
            this.isInitialized = true;
        },

        initializeIfNeeded() {
            if (!this.isInitialized) {
                const defaultRange = getDefaultDateRange();
                this.dateRange.start = defaultRange.start;
                this.dateRange.end = defaultRange.end;
                this.isInitialized = true;
            }
        },

        reset() {
            this.isInitialized = false;
            const defaultRange = getDefaultDateRange();
            this.dateRange.start = defaultRange.start;
            this.dateRange.end = defaultRange.end;
        }
    }
});

export const useAttendanceFiltersStore = defineStore('attendanceFilters', {
    state: () => ({
        selectedDate: '',
        selectedOperationKey: '', // `${id}` or 'other'
        isInitialized: false
    }),

    actions: {
        setDate(date: string) {
            this.selectedDate = date;
            this.isInitialized = true;
        },

        setOperationKey(key: string) {
            this.selectedOperationKey = key;
            this.isInitialized = true;
        },

        initializeIfNeeded(defaultDate: string, defaultOpKey: string) {
            if (!this.isInitialized) {
                this.selectedDate = defaultDate;
                this.selectedOperationKey = defaultOpKey;
                this.isInitialized = true;
            }
        },

        reset() {
            this.isInitialized = false;
            this.selectedDate = '';
            this.selectedOperationKey = '';
        }
    }
});
