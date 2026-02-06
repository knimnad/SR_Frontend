<template>
    <v-container fluid class="pa-6">
        <div class="text-h6 text-sm-h4 font-weight-bold pb-4 d-none d-sm-block">Order Management</div>

        <!-- Filters -->
        <v-row class="mb-4" align="start">
            <v-col cols="12" md="4">
                <v-text-field v-model="searchQuery" prepend-inner-icon="mdi-magnify" label="Search orders..."
                    density="comfortable" @input="onSearchChange" clearable />
            </v-col>

            <v-col cols="12" md="3">
                <v-select v-model="statusFilter" :items="statusOptions" label="Filter by Status" density="comfortable"
                    clearable @update:model-value="onFilterChange" />
            </v-col>

            <v-spacer />

            <v-btn color="primary" prepend-icon="mdi-refresh" @click="loadOrders" :loading="loading">
                Refresh
            </v-btn>
        </v-row>

        <v-card class="elevation-2" style="border-top: 4px solid #4caf50">
            <v-data-table striped="even" :headers="headers" :items="filteredOrders" :loading="loading" item-key="id"
                density="comfortable" :items-per-page="10">
                <template #item.customer="{ item }">
                    <div class="text-body-2">
                        <strong>{{ getCustomerName(item) }}</strong>
                        <div class="text-caption text-medium-emphasis">
                            {{ item.email }}
                        </div>
                    </div>
                </template>

                <template #item.products="{ item }">
                    <div class="text-body-2">
                        <div v-for="(product, index) in item.products.slice(0, 2)" :key="product.product_id"
                            class="text-caption">
                            {{ product.name }} ({{ product.quantity }})
                        </div>
                        <div v-if="item.products.length > 2" class="text-caption text-medium-emphasis">
                            +{{ item.products.length - 2 }} more...
                        </div>
                    </div>
                </template>

                <template #item.total_items="{ item }">
                    <v-chip size="small" color="info">
                        {{ getTotalItems(item) }}
                    </v-chip>
                </template>

                <template #item.total_amount="{ item }">
                    <div class="text-body-2 font-weight-medium">
                        {{ formatAmount(getTotalAmount(item)) }}
                    </div>
                </template>

                <template #item.status="{ item }">
                    <v-chip :color="getStatusColor(item.status)" size="small">
                        {{ formatStatus(item.status) }}
                    </v-chip>
                </template>

                <template #item.created_at="{ item }">
                    <div class="text-body-2">
                        {{ formatTimestamp(item.created_at) }}
                    </div>
                </template>

                <template #item.actions="{ item }">
                    <v-menu>
                        <template v-slot:activator="{ props }">
                            <v-btn icon="mdi-dots-vertical" size="small" variant="text" v-bind="props" />
                        </template>
                        <v-list>
                            <v-list-item @click="viewOrder(item)" prepend-icon="mdi-eye">
                                <v-list-item-title>View Details</v-list-item-title>
                            </v-list-item>
                            <v-list-item @click="updateOrderStatus(item)" prepend-icon="mdi-pencil"
                                :disabled="!hasPermission('order_management', ['update'])">
                                <v-list-item-title>Update Status</v-list-item-title>
                            </v-list-item>
                            <v-list-item @click="deleteOrder(item)" prepend-icon="mdi-delete"
                                :disabled="!hasPermission('order_management', ['delete'])" class="text-error">
                                <v-list-item-title>Delete</v-list-item-title>
                            </v-list-item>
                        </v-list>
                    </v-menu>
                </template>
            </v-data-table>
        </v-card>

        <!-- Order Details Dialog -->
        <v-dialog v-model="orderDialog.show" max-width="600px">
            <v-card>
                <v-card-title class="d-flex align-center">
                    <v-icon class="me-2">mdi-receipt</v-icon>
                    Order Details
                </v-card-title>
                <v-card-text v-if="orderDialog.order">
                    <v-row>
                        <v-col cols="6">
                            <v-text-field label="Order ID" :model-value="orderDialog.order.id" readonly
                                density="comfortable" />
                        </v-col>
                        <v-col cols="6">
                            <v-text-field label="Status" :model-value="formatStatus(orderDialog.order.status)" readonly
                                density="comfortable" />
                        </v-col>
                        <v-col cols="6">
                            <v-text-field label="Customer Name" :model-value="getCustomerName(orderDialog.order)"
                                readonly density="comfortable" />
                        </v-col>
                        <v-col cols="6">
                            <v-text-field label="Customer Email" :model-value="orderDialog.order.email" readonly
                                density="comfortable" />
                        </v-col>
                        <v-col cols="6">
                            <v-text-field label="Phone" :model-value="orderDialog.order.phone" readonly
                                density="comfortable" />
                        </v-col>
                        <v-col cols="6">
                            <v-text-field label="Country" :model-value="orderDialog.order.country" readonly
                                density="comfortable" />
                        </v-col>
                        <v-col cols="12">
                            <v-text-field label="Address" :model-value="getFullAddress(orderDialog.order)" readonly
                                density="comfortable" />
                        </v-col>
                        <v-col cols="12">
                            <div class="text-subtitle-2 mb-2">Products:</div>
                            <v-card variant="outlined" class="mb-2" v-for="product in orderDialog.order.products"
                                :key="product.product_id">
                                <v-card-text class="py-2">
                                    <v-row dense>
                                        <v-col cols="6">
                                            <div class="text-body-2 font-weight-medium">{{ product.name }}</div>
                                            <div class="text-caption text-medium-emphasis">{{ product.category }}</div>
                                        </v-col>
                                        <v-col cols="3" class="text-center">
                                            <div class="text-body-2">Qty: {{ product.quantity }}</div>
                                        </v-col>
                                        <v-col cols="3" class="text-right">
                                            <div class="text-body-2">{{ formatAmount(product.price) }}</div>
                                            <div class="text-caption">{{ formatAmount(product.price * product.quantity)
                                                }}</div>
                                        </v-col>
                                    </v-row>
                                </v-card-text>
                            </v-card>
                        </v-col>
                        <v-col cols="6">
                            <v-text-field label="Total Items" :model-value="getTotalItems(orderDialog.order)" readonly
                                density="comfortable" />
                        </v-col>
                        <v-col cols="6">
                            <v-text-field label="Total Amount"
                                :model-value="formatAmount(getTotalAmount(orderDialog.order))" readonly
                                density="comfortable" />
                        </v-col>
                        <v-col cols="12" v-if="orderDialog.order.comment">
                            <v-textarea label="Comments" :model-value="orderDialog.order.comment" readonly
                                density="comfortable" rows="3" />
                        </v-col>
                        <v-col cols="6">
                            <v-text-field label="Created At"
                                :model-value="formatTimestamp(orderDialog.order.created_at)" readonly
                                density="comfortable" />
                        </v-col>
                        <v-col cols="6">
                            <v-text-field label="Updated At"
                                :model-value="formatTimestamp(orderDialog.order.updated_at)" readonly
                                density="comfortable" />
                        </v-col>
                    </v-row>
                </v-card-text>
                <v-card-actions>
                    <v-spacer />
                    <v-btn color="grey" @click="orderDialog.show = false">Close</v-btn>
                </v-card-actions>
            </v-card>
        </v-dialog>

        <!-- Status Update Dialog -->
        <v-dialog v-model="statusDialog.show" max-width="400px">
            <v-card>
                <v-card-title>Update Order Status</v-card-title>
                <v-card-text>
                    <v-select v-model="statusDialog.newStatus" :items="statusOptions" label="New Status"
                        density="comfortable" />
                </v-card-text>
                <v-card-actions>
                    <v-spacer />
                    <v-btn color="grey" @click="statusDialog.show = false">Cancel</v-btn>
                    <v-btn color="primary" @click="confirmStatusUpdate" :loading="statusUpdating">
                        Update
                    </v-btn>
                </v-card-actions>
            </v-card>
        </v-dialog>

        <!-- Delete Confirmation Dialog -->
        <v-dialog v-model="deleteDialog.show" max-width="400px">
            <v-card>
                <v-card-title class="text-h6">Confirm Delete</v-card-title>
                <v-card-text>
                    Are you sure you want to delete this order? This action cannot be undone.
                </v-card-text>
                <v-card-actions>
                    <v-spacer />
                    <v-btn color="grey" @click="deleteDialog.show = false">Cancel</v-btn>
                    <v-btn color="error" @click="confirmDelete" :loading="deleting">
                        Delete
                    </v-btn>
                </v-card-actions>
            </v-card>
        </v-dialog>
    </v-container>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useAuth } from '@/composables/useAuth';
import { useAlertStore } from '@/stores/alert';
import { useLoadingStore } from '@/stores/loading';

definePageMeta({
    middleware: 'admin-auth',
    requiredPermissions: ['order_management'],
});

const { $axios } = useNuxtApp();
const alertStore = useAlertStore();
const loadingStore = useLoadingStore();
const { hasPermission } = useAuth();

interface Product {
    product_id: number;
    category: string;
    name: string;
    price: number;
    quantity: number;
}

interface Order {
    id: number;
    fname: string;
    lname: string;
    email: string;
    phone: string;
    street_address: string;
    city: string;
    postal_code: string;
    country: string;
    comment?: string;
    products: Product[];
    status: string;
    created_at: number;
    updated_at: number;
}

const loading = ref(false);
const statusUpdating = ref(false);
const deleting = ref(false);
const orders = ref<Order[]>([]);
const searchQuery = ref('');
const statusFilter = ref<string | null>(null);

// Dialog states
const orderDialog = ref({
    show: false,
    order: null as Order | null
});

const statusDialog = ref({
    show: false,
    order: null as Order | null,
    newStatus: ''
});

const deleteDialog = ref({
    show: false,
    order: null as Order | null
});

const statusOptions = [
    'pending',
    'confirmed',
    'processing',
    'shipped',
    'delivered',
    'cancelled'
];

const headers = [
    { title: 'ID', key: 'id', sortable: true },
    { title: 'Customer', key: 'customer', sortable: true },
    { title: 'Products', key: 'products', sortable: false },
    { title: 'Total Items', key: 'total_items', sortable: true, align: 'center' },
    { title: 'Total Amount', key: 'total_amount', sortable: true, align: 'end' },
    { title: 'Status', key: 'status', sortable: true },
    { title: 'Created At', key: 'created_at', sortable: true },
    { title: 'Actions', key: 'actions', sortable: false, align: 'center' },
] as const;

// Computed properties
const filteredOrders = computed(() => {
    let filtered = orders.value;

    // Filter by search query
    if (searchQuery.value) {
        const query = searchQuery.value.toLowerCase();
        filtered = filtered.filter(order =>
            getCustomerName(order).toLowerCase().includes(query) ||
            order.email.toLowerCase().includes(query) ||
            order.products.some(p => p.name.toLowerCase().includes(query))
        );
    }

    // Filter by status
    if (statusFilter.value) {
        filtered = filtered.filter(order => order.status === statusFilter.value);
    }

    return filtered;
});

// Format helpers
function formatAmount(value: number | null): string {
    if (value === null) return '—';
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(value);
}

function formatDateTime(dateString: string): string {
    return new Date(dateString).toLocaleString('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
    });
}

function formatTimestamp(timestamp: number): string {
    return new Date(timestamp * 1000).toLocaleString('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
    });
}

function getCustomerName(order: Order): string {
    return `${order.fname} ${order.lname}`.trim();
}

function getFullAddress(order: Order): string {
    return `${order.street_address}, ${order.city}, ${order.postal_code}`;
}

function getTotalItems(order: Order): number {
    return order.products.reduce((total, product) => total + product.quantity, 0);
}

function getTotalAmount(order: Order): number {
    return order.products.reduce((total, product) => total + (product.price * product.quantity), 0);
}

function formatStatus(status: string): string {
    return status.charAt(0).toUpperCase() + status.slice(1);
}

function getStatusColor(status: string): string {
    const colors: Record<string, string> = {
        pending: 'orange',
        confirmed: 'blue',
        processing: 'purple',
        shipped: 'teal',
        delivered: 'green',
        cancelled: 'red',
    };
    return colors[status] || 'grey';
}

// Data loading
async function loadOrders() {
    loading.value = true;
    try {
        loadingStore.start();
        const response = await $axios.get('/website/product_purchase_request/?skip=0&limit=1000');
        orders.value = response.data || [];
    } catch (error: any) {
        if (error?.response?.status !== 404) {
            alertStore.showErrorAlert('Failed to load orders');
        }
        orders.value = [];
    } finally {
        loadingStore.stop();
        loading.value = false;
    }
}

// Event handlers
function onSearchChange() {
    // Debounce search if needed
}

function onFilterChange() {
    // Filter change handled by computed property
}

function viewOrder(order: Order) {
    orderDialog.value.order = order;
    orderDialog.value.show = true;
}

function updateOrderStatus(order: Order) {
    statusDialog.value.order = order;
    statusDialog.value.newStatus = order.status;
    statusDialog.value.show = true;
}

async function confirmStatusUpdate() {
    if (!statusDialog.value.order || !statusDialog.value.newStatus) return;

    statusUpdating.value = true;
    try {
        loadingStore.start();
        const orderId = statusDialog.value.order.id;
        const newStatus = statusDialog.value.newStatus;

        const response = await $axios.patch(`/website/product_purchase_request/${orderId}/status?status=${newStatus}`);

        // Update local state with response data
        const orderIndex = orders.value.findIndex(o => o.id === orderId);
        if (orderIndex !== -1) {
            orders.value[orderIndex] = response.data;
        }

        statusDialog.value.show = false;
        alertStore.showSuccessAlert('Order status updated successfully');
    } catch (error: any) {
        alertStore.showErrorAlert(
            'Failed to update order status',
            error?.response?.data?.detail || 'Please try again'
        );
    } finally {
        loadingStore.stop();
        statusUpdating.value = false;
    }
}

function deleteOrder(order: Order) {
    deleteDialog.value.order = order;
    deleteDialog.value.show = true;
}

async function confirmDelete() {
    if (!deleteDialog.value.order) return;

    deleting.value = true;
    try {
        loadingStore.start();
        const orderId = deleteDialog.value.order.id;

        await $axios.delete(`/website/product_purchase_request/${orderId}`);

        // Remove from local state
        orders.value = orders.value.filter(o => o.id !== orderId);

        deleteDialog.value.show = false;
        alertStore.showSuccessAlert('Order deleted successfully');
    } catch (error: any) {
        alertStore.showErrorAlert(
            'Failed to delete order',
            error?.response?.data?.detail || 'Please try again'
        );
    } finally {
        loadingStore.stop();
        deleting.value = false;
    }
}

// Lifecycle
onMounted(() => {
    loadOrders();
});
</script>

<style scoped>
.v-data-table {
    border-radius: 8px;
}

.text-error {
    color: rgb(var(--v-theme-error));
}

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

  /* Reduce text field height to match row height */
  :deep(.v-text-field .v-field) {
    min-height: 21px !important;
    height: 21px !important;
  }

  :deep(.v-text-field .v-field__field) {
    height: 21px !important;
    padding-top: 0px !important;
    padding-bottom: 0px !important;
  }

  :deep(.v-text-field .v-field__input) {
    min-height: 21px !important;
    height: 21px !important;
    padding: 0px 4px !important;
    line-height: 21px !important;
  }

  :deep(.v-text-field input) {
    height: 21px !important;
    line-height: 21px !important;
    padding: 0px 4px !important;
  }

  /* Hide input details/messages */
  :deep(.v-input__details) {
    display: none !important;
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

  /* Hide number input arrows on mobile */
  :deep(input[type="number"]::-webkit-outer-spin-button),
  :deep(input[type="number"]::-webkit-inner-spin-button) {
    -webkit-appearance: none;
    margin: 0;
  }

  :deep(input[type="number"]) {
    -moz-appearance: textfield;
    appearance: textfield;
  }

  :deep(.v-data-table-header) {
    white-space: nowrap;
  }
}
</style>