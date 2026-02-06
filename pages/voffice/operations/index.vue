<template>
  <v-container fluid class="pa-6">
    <div class="text-h6 text-sm-h4 font-weight-bold pb-4 d-none d-sm-block">Operation Management</div>

    <v-row class="mb-4">
      <v-spacer></v-spacer>
      <v-btn
        prepend-icon="mdi-plus-circle-outline"
        color="primary"
        class="ml-2"
        @click="openCreate()"
        :disabled="!hasPermission('operation_management', ['create'])"
      >
        Create Operation
      </v-btn>
    </v-row>

    <v-row class="elevation-2" style="border-top: 4px solid #4caf50">
      <v-data-table-server
        v-model:items-per-page="itemsPerPage"
        v-model:sort-by="sortBy"
        :headers="headers"
        :items="sortedItems"
        :items-length="totalItems"
        :loading="loading"
        item-value="id"
        @update:options="loadItems"
        class="elevation-0 green-table"
        style="background: linear-gradient(135deg, #f1f8e9 0%, #ffffff 100%)"
        striped="even"
      >
      <template #item.order="{ item }">
            <div class="d-flex align-center ga-1">
              <v-text-field
                :model-value="item.display_order"
                @update:model-value="updateDisplayOrder(item, $event)"
                type="number"
                density="compact"
                hide-details
                style="width: 60px;"
              />
              <v-btn 
                icon="mdi-arrow-up" 
                size="x-small" 
                variant="text"
                :disabled="isFirstOperation(item)"
                @click="moveOperation(item, 'up')"
              />
              <v-btn 
                icon="mdi-arrow-down" 
                size="x-small" 
                variant="text"
                :disabled="isLastOperation(item)"
                @click="moveOperation(item, 'down')"
              />
            </div>
          </template>
        <template #item.code="{ item }"><code>{{ item.code }}</code></template>
        <template #item.name="{ item }">
          <span :class="isMobile ? 'mobile-operation-name' : ''">{{ item.name }}</span>
        </template>
        <template #item.status="{ item }">
          <v-chip 
            :color="item.isActive ? 'green' : 'red'"
            :size="isMobile ? 'x-small' : 'default'"
            density="compact"
          >
            {{ item.isActive ? 'Active' : 'Inactive' }}
          </v-chip>
        </template>
        <template #item.actions="{ item }">
           <v-col v-if="!isMobile">
            <v-row justify="end">
            <v-btn
              size="small"
              class="mx-2"
              color="indigo"
              :disabled="!hasPermission('operation_management', ['update'])"
              @click="openEdit(item)"
            >
              edit
            </v-btn>

            <v-btn
              size="small"
              class="mx-2"
              color="warning"
              :disabled="!hasPermission('operation_management', ['update'])"
              @click="openRates(item)"
            >
              rates
            </v-btn>

            <v-btn
              size="small"
              class="mx-2"
              color="teal"
              :disabled="!hasPermission('operation_management', ['update'])"
              @click="openSubtypes(item)"
            >
              subtypes
            </v-btn>

            <v-btn
              size="small"
              class="mx-2"
              :color="item.isActive ? 'red' : 'green'"
              :disabled="!hasPermission('operation_management', ['update'])"
              @click="toggleActive(item)"
            >
              {{ item.isActive ? 'deactivate' : 'activate' }}
            </v-btn>

            <v-btn
              size="small"
              class="mx-2"
              color="error"
              :disabled="!hasPermission('operation_management', ['delete'])"
              @click="remove(item)"
            >
              delete
            </v-btn>
          </v-row>
           </v-col>
           
           <!-- Mobile menu -->
           <div v-else>
            <v-menu>
              <template v-slot:activator="{ props }">
                <v-btn
                  icon="mdi-dots-vertical"
                  size="x-small"
                  v-bind="props"
                  variant="text"
                  density="compact"
                ></v-btn>
              </template>
              <v-list density="compact">
                <v-list-item
                  :disabled="!hasPermission('operation_management', ['update'])"
                  @click="openEdit(item)"
                >
                  <v-list-item-title>
                    <v-icon color="indigo" size="small" class="mr-2">mdi-pencil</v-icon>
                    Edit
                  </v-list-item-title>
                </v-list-item>
                
                <v-list-item
                  :disabled="!hasPermission('operation_management', ['update'])"
                  @click="openRates(item)"
                >
                  <v-list-item-title>
                    <v-icon color="warning" size="small" class="mr-2">mdi-currency-usd</v-icon>
                    Rates
                  </v-list-item-title>
                </v-list-item>
                
                <v-list-item
                  :disabled="!hasPermission('operation_management', ['update'])"
                  @click="openSubtypes(item)"
                >
                  <v-list-item-title>
                    <v-icon color="teal" size="small" class="mr-2">mdi-format-list-bulleted</v-icon>
                    Subtypes
                  </v-list-item-title>
                </v-list-item>
                
                <v-divider></v-divider>
                
                <v-list-item
                  :disabled="!hasPermission('operation_management', ['update'])"
                  @click="toggleActive(item)"
                >
                  <v-list-item-title>
                    <v-icon :color="item.isActive ? 'red' : 'green'" size="small" class="mr-2">
                      {{ item.isActive ? 'mdi-cancel' : 'mdi-check-circle' }}
                    </v-icon>
                    {{ item.isActive ? 'Deactivate' : 'Activate' }}
                  </v-list-item-title>
                </v-list-item>
                
                <v-list-item
                  :disabled="!hasPermission('operation_management', ['delete'])"
                  @click="remove(item)"
                >
                  <v-list-item-title>
                    <v-icon color="error" size="small" class="mr-2">mdi-delete</v-icon>
                    Delete
                  </v-list-item-title>
                </v-list-item>
              </v-list>
            </v-menu>
           </div>
        </template>
      </v-data-table-server>

      <!-- dialogs -->
      <CreateEditOperation
        v-if="opDialog"
        :show="opDialog"
        :model="editing || null"
        @close="opDialog = false"
        @saved="onSaved"
      />

      <ManageRates
        v-if="ratesDialog"
        :show="ratesDialog"
        :operation="selected"
        @close="ratesDialog = false"
      />

      <ManageSubtypes
        v-if="subtypesDialog"
        :show="subtypesDialog"
        :operation="selected"
        @close="subtypesDialog = false"
      />
    </v-row>
  </v-container>
</template>

<script setup lang="ts">
import CreateEditOperation from '~/components/operations/CreateEditOperation.vue';
import ManageRates from '~/components/operations/ManageRates.vue';
import ManageSubtypes from '~/components/operations/ManageSubtypes.vue';
import { useDisplay } from 'vuetify';

definePageMeta({
  middleware: "admin-auth",
  requiredPermissions: ["operation_management"],
});
const { hasPermission } = useAuth();

const { $axios } = useNuxtApp();
const loadingStore = useLoadingStore();
const alertStore = useAlertStore();

const { mobile } = useDisplay();
const isMobile = computed(() => mobile.value);

const itemsPerPage = ref(20);
const sortBy = ref([{ key: "code", order: "asc" as const }]);
const serverItems = ref<any[]>([]);
const loading = ref(true);
const totalItems = ref(0);

const headers = ref([
  { title: "Order", key: "order", width: '120px', sortable: false },
  { title: "Code", key: "code", align: "start" as const, sortable: false },
  { title: "Name", key: "name", align: "start" as const, sortable: false },
  { title: "Description", key: "description", align: "start" as const, sortable: false },
  { title: "Status", key: "status", align: "center" as const, sortable: false },
  { title: "Actions", key: "actions", align: "end" as const, sortable: false },
]);

const opDialog = ref(false);
const ratesDialog = ref(false);
const subtypesDialog = ref(false);
const editing = ref<any | null>(null);
const selected = ref<any | null>(null);

const fetchOperations = async ({ page, itemsPerPage }: { page: number; itemsPerPage: number }) => {
  try {
    const token = useCookie("access_token");
    const config = useRuntimeConfig();
    const skip = (page - 1) * itemsPerPage;
    const url = `${config.public.apiBase}/operation/all?skip=${skip}&limit=${itemsPerPage}`;
    const res = await $fetch(url, {
      method: "GET",
      headers: { Authorization: `Bearer ${token.value}` },
    });
    return { items: res as any[], total: (res as any[]).length < itemsPerPage ? skip + (res as any[]).length : skip + 2000 };
  } catch {
    return { items: [], total: 0 };
  }
};

const loadItems = (options = { page: 1, itemsPerPage: itemsPerPage.value, sortBy: [] as any[] }) => {
  loading.value = true;
  fetchOperations(options).then(({ items, total }) => {
    serverItems.value = items;
    totalItems.value = total;
    loading.value = false;
  });
};

onMounted(() => loadItems());

const openCreate = () => {
  editing.value = null;
  opDialog.value = true;
};

const openEdit = (item: any) => {
  editing.value = { ...item };
  opDialog.value = true;
};

const openRates = (item: any) => {
  selected.value = { ...item };
  ratesDialog.value = true;
};

const openSubtypes = (item: any) => {
  selected.value = { ...item };
  subtypesDialog.value = true;
};

const onSaved = () => {
  opDialog.value = false;
  loadItems({ page: 1, itemsPerPage: itemsPerPage.value, sortBy: [] });
};

// Sort operations by display_order
const sortedItems = computed(() => {
  return [...serverItems.value].sort((a, b) => {
    const orderA = Number(a.display_order ?? 0);
    const orderB = Number(b.display_order ?? 0);
    return orderA - orderB;
  });
});

const isFirstOperation = (item: any) => {
  return sortedItems.value.indexOf(item) === 0;
};

const isLastOperation = (item: any) => {
  return sortedItems.value.indexOf(item) === sortedItems.value.length - 1;
};

const updateDisplayOrder = async (item: any, newOrder: any) => {
  const orderNum = Number(newOrder);
  if (isNaN(orderNum) || orderNum < 0) return;
  
  try {
    loadingStore.start();
    item.display_order = orderNum;
    
    // Update just this item using reorder API
    await $axios.put('/operation/reorder', [
      { id: item.id, display_order: orderNum }
    ]);
    
    await loadItems({ page: 1, itemsPerPage: itemsPerPage.value, sortBy: [] });
    alertStore.showSuccessAlert('Display order updated');
  } catch (e: any) {
    alertStore.showErrorAlert('Failed to update display order');
    await loadItems({ page: 1, itemsPerPage: itemsPerPage.value, sortBy: [] });
  } finally {
    loadingStore.stop();
  }
};

const moveOperation = async (item: any, direction: 'up' | 'down') => {
  const currentIndex = sortedItems.value.indexOf(item);
  const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
  
  if (targetIndex < 0 || targetIndex >= sortedItems.value.length) return;
  
  const currentItem = sortedItems.value[currentIndex];
  const targetItem = sortedItems.value[targetIndex];
  
  // Swap display_order values
  const tempOrder = currentItem.display_order ?? 0;
  currentItem.display_order = targetItem.display_order ?? 0;
  targetItem.display_order = tempOrder;
  
  // Send update to backend
  try {
    loadingStore.start();
    await $axios.put('/operation/reorder', [
      { id: currentItem.id, display_order: currentItem.display_order },
      { id: targetItem.id, display_order: targetItem.display_order }
    ]);
    
    await loadItems({ page: 1, itemsPerPage: itemsPerPage.value, sortBy: [] });
    alertStore.showSuccessAlert('Order updated');
  } catch (e: any) {
    alertStore.showErrorAlert('Failed to update order');
    await loadItems({ page: 1, itemsPerPage: itemsPerPage.value, sortBy: [] });
  } finally {
    loadingStore.stop();
  }
};

const toggleActive = async (item: any) => {
  if (!confirm(`\nAre you sure you want to ${item.isActive ? "deactivate" : "activate"} ${item.name}?\n`)) return;
  try {
    loadingStore.start();
    const r = await $axios.put(`/operation/${item.id}`, { isActive: item.isActive ? 0 : 1 });
    if (r.status === 200) {
      alertStore.showSuccessAlert("Status updated");
      loadItems({ page: 1, itemsPerPage: itemsPerPage.value, sortBy: [] });
    } else throw new Error();
  } catch {
    alertStore.showErrorAlert("Update failed");
  } finally {
    loadingStore.stop();
  }
};

const remove = async (item: any) => {
  if (!confirm(`\nDelete operation "${item.name}"? This cannot be undone.\n`)) return;
  try {
    loadingStore.start();
    const r = await $axios.delete(`/operation/${item.id}`);
    if (r.status === 200) {
      alertStore.showSuccessAlert("Deleted");
      loadItems({ page: 1, itemsPerPage: itemsPerPage.value, sortBy: [] });
    } else throw new Error();
  } catch (e: any) {
    alertStore.showErrorAlert("Delete failed", e?.response?.data?.detail || "");
  } finally {
    loadingStore.stop();
  }
};
</script>

<style scoped>
@media (max-width: 600px) {
  /* Mobile operation name - standard readable size */
  .mobile-operation-name {
    font-size: 0.875rem !important;
    font-weight: 500;
    line-height: 1.5;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 250px;
    display: block;
  }

  /* Remove padding from table cells */
  :deep(.v-data-table__td) {
    padding: 0px 4px !important;
    height: 21px !important;
    max-height: 21px !important;
  }

  :deep(.v-data-table__th) {
    padding: 4px 4px !important;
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
</style>
