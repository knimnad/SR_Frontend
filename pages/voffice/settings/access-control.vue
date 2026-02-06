<template>
  <v-container fluid class="pa-6">
    <h1 class="text-h4 font-weight-bold mb-4">Manage Roles and Permissions</h1>
    <v-row class="mb-4">
      <v-spacer></v-spacer>
      <v-btn
        prepend-icon="mdi-plus-circle-outline"
        color="primary"
        class="ml-2"
        @click="roleCreate = true"
        :disabled="!hasPermission('role_permissions_access_control', ['create'])"
        >Create Role</v-btn
      >
    </v-row>
    <v-row class="elevation-2" style="border-top: 4px solid #4caf50">
      <v-data-table-server
        v-model:items-per-page="itemsPerPage"
        :headers="headers"
        :items="serverItems"
        :items-length="totalItems"
        :loading="loading"
        :search="search"
        item-value="name"
        @update:options="loadItems"
        class="elevation-0 green-table"
        style="background: linear-gradient(135deg, #f1f8e9 0%, #ffffff 100%)"
      >
        <template v-slot:item.actions="{ item }">
          <v-btn
            color="purple"
            size="small"
            @click="assingPermissionsHanller(item)"
            :disabled="item.name.toLowerCase() == 'Supper Admin'.toLowerCase() || !hasPermission('role_permissions_access_control', ['update'])"
          >
            Assing Permissions
          </v-btn>
        </template>
      </v-data-table-server>
    </v-row>
    <!-- create role -->
    <v-col cols="12" md="6">
      <v-dialog
        transition="dialog-top-transition"
        width="auto"
        v-model="roleCreate"
        persistent
      >
        <template v-slot:default="{ isActive }">
          <v-card>
            <v-toolbar title="Create a Role"></v-toolbar>

            <v-card-text class="text-h2 py-6 px-3">
              <v-form ref="formRoleCreate">
                <v-col>
                  <v-text-field
                    width="440px"
                    v-model="roleName"
                    :rules="[(v) => !!v || 'Role name is required']"
                    label="Role Name"
                    required
                  ></v-text-field>
                  <v-textarea
                    width="440px"
                    v-model="roleDiscription"
                    :rules="[(v) => !!v || 'Discription is required']"
                    label="Discription"
                    required
                  ></v-textarea>
                </v-col>
              </v-form>
            </v-card-text>

            <v-card-actions class="justify-end">
              <v-btn
                color="primary"
                text="Create"
                @click="createRoleOnDb"
              ></v-btn>
              <v-btn
                color="warning"
                text="Close"
                @click="isActive.value = false"
              ></v-btn>
            </v-card-actions>
          </v-card>
        </template>
      </v-dialog>
    </v-col>
    
    <!-- assing permision -->
    <v-dialog
      transition="dialog-top-transition"
      width="auto"
      min-width="450px"
      v-model="assingPermissions"
      persistent
      scrollable
    >
      <template v-slot:default="{ isActive }">
        <v-card>
          <v-toolbar :title="selectedRoleName"></v-toolbar>

          <v-card-text class="py-6 px-3">
            <AssingPermisonToRole
              :roleId="selectedRoleId"
              :saveRole="saveRolePermissions"
              :selectedRoleCurrentPermissions="selectedRoleCurrentPermissions"
              callFrom="role_to_permissions"
              @permission_assign_emit="permissionAssignEmit"
            />
          </v-card-text>

          <v-card-actions class="justify-end">
            <v-btn
              color="primary"
              text="Assign"
              @click="saveRolePermissions = true"
            ></v-btn>
            <v-btn
              color="warning"
              text="Close"
              @click="
                isActive.value = false;
                saveRolePermissions = false;
                selectedRoleName = null;
                selectedRoleId = null;
              "
            ></v-btn>
          </v-card-actions>
        </v-card>
      </template>
    </v-dialog>
  </v-container>
</template>
<script setup>
definePageMeta({
  middleware: 'admin-auth',
  requiredPermissions : ['settings', "role_permissions_access_control"]
});
const { hasPermission } = useAuth();

import AssingPermisonToRole from "~/components/settings/access_controle/AssingPermisonToRole.vue";

const loadingStore = useLoadingStore();
const alertStore = useAlertStore();
const { $axios } = useNuxtApp();

const roleName = ref("");
const roleDiscription = ref("");
const formRoleCreate = ref(null);

const headers = ref([
  { title: "Name", key: "name", align: "start", sortable: true },
  { title: "Description", key: "description", align: "start" },
  { title: "Actions", key: "actions", align: "end", sortable: false },
]);

const itemsPerPage = ref(10);
const serverItems = ref([]);
const loading = ref(true);
const totalItems = ref(0);
const search = ref("");

const roleCreate = ref(false);
const assingPermissions = ref(false);
const selectedRoleName = ref(null);
const selectedRoleId = ref(null);
const saveRolePermissions = ref(false);
const selectedRoleCurrentPermissions = ref([]);

const fetchRoles = async ({ page, itemsPerPage, sortBy }) => {
  try {
    const token = useCookie("access_token");
    const config = useRuntimeConfig();
    const skip = (page - 1) * itemsPerPage;
    const params = new URLSearchParams({
      skip: skip.toString(),
      limit: itemsPerPage.toString(),
    });

    const response = await $fetch(
      `${config.public.apiBase}/role/all?${params}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token.value}`,
          "Content-Type": "application/json",
        },
      }
    );
    return { items: response, total: 10 };
  } catch (error) {
    return { items: [], total: 0 };
  }
};

const loadItems = (
  options = { page: 1, itemsPerPage: itemsPerPage.value, sortBy: [] }
) => {
  loading.value = true;
  fetchRoles(options).then(({ items, total }) => {
    serverItems.value = items;
    totalItems.value = total;
    loading.value = false;
  });
};

const createRoleOnDb = async () => {
  try {
    const { valid } = await formRoleCreate.value.validate();
    if (!valid) return;
    loadingStore.start();
    const payload = {
      name: roleName.value,
      description: roleDiscription.value,
    };
    const response = await $axios.post(`/role`, payload);
    if (response.status === 200) {
      loadItems({ page: 1, itemsPerPage: itemsPerPage.value, sortBy: [] });
    } else {
      throw new Error("Role creation failed");
    }
    loadingStore.stop();
    roleName.value = "";
    roleDiscription.value = "";
    roleCreate.value = false;
    alertStore.showSuccessAlert("Role created successfully");
  } catch (error) {
    loadingStore.stop();
    alertStore.showErrorAlert("Failed to create role");
  }
};

const assingPermissionsHanller = async (roleData) => {
  try {
    loadingStore.start();
    const response = await $axios.get("/role/permission_by/" + roleData.id);

    if (response.status === 200) {
      loadingStore.stop();
      selectedRoleCurrentPermissions.value = response.data.permissions
      assingPermissions.value = true;
      selectedRoleName.value = "Assign Permissions to Role " + roleData.name;
      selectedRoleId.value = roleData.id;
    } else {
      throw new Error("Role creation failed");
    }
  } catch {
    alertStore.showErrorAlert("Error loading permissions", "Please try again");
    loadingStore.stop();
  }
};

const permissionAssignEmit = ({ btn, update_status }) => {
  saveRolePermissions.value = btn;
  if (update_status) {
    assingPermissions.value = false;
  }
};
</script>
<style scoped>
.green-table :deep(.v-data-table__th) {
  background-color: #e8f5e8 !important;
  color: #000000 !important;
  font-weight: 600 !important;
}

.green-table :deep(.v-data-table-header__content) {
  color: #000000 !important;
}

.green-table :deep(.v-data-table__tr:hover) {
  background-color: #f1f8e9 !important;
}

.green-table :deep(.v-data-table__tr:nth-child(even)) {
  background-color: #fafafa;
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
