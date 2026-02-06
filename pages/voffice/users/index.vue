<template>
  <v-container fluid class="pa-6">
    <div class="text-h6 text-sm-h4 font-weight-bold pb-4 d-none d-sm-block">User Management</div>

    <v-row class="mb-4">
      <v-spacer></v-spacer>
      <v-btn
        prepend-icon="mdi-plus-circle-outline"
        color="primary"
        class="ml-2"
        @click="userCreate = true"
        :disabled="!hasPermission('user_management', ['create'])"
        >Create User</v-btn
      >
    </v-row>

    <!-- user table -->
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
        striped="even"
      >
        <template v-slot:item.name="{ item }">
           <span :class="isMobile ? 'mobile-user-name' : ''">{{ item.fname + " " + item.lname }}</span>
        </template>
        <template v-slot:item.role="{ item }">
          {{ item.roles.map((role) => role.name).join(", ") }}
        </template>

        <template v-slot:item.status="{ item }">
          <v-chip 
            :color="item.isActive == 0 ? 'red' : 'green'"
            :size="isMobile ? 'x-small' : 'default'"
            density="compact"
          >
            {{ item.isActive == 0 ? "Deactivated" : "Activated" }}
          </v-chip>
        </template>

        <template v-slot:item.actions="{ item }">
          <v-col v-if="!isMobile">
            <v-row justify="end">
              <v-btn
                size="small"
                class="mx-2"
                :color="item.isActive == 0 ? 'green' : 'red'"
                :disabled="
                  item.roles.some(
                    (role) =>
                      role.name.toLowerCase() == 'Supper Admin'.toLowerCase()
                  ) || !hasPermission('user_management', ['update'])
                "
                @click="
                  activeDeactive(
                    item.isActive,
                    item.fname + ' ' + item.lname,
                    item.id
                  )
                "
                >{{ item.isActive == 0 ? "Activete" : "Deactivate" }}
              </v-btn>

              <v-btn
                size="small"
                class="mx-2"
                color="warning"
                :disabled="
                  item.roles.some(
                    (role) =>
                      role.name.toLowerCase() == 'Supper Admin'.toLowerCase()
                  ) || !hasPermission('user_management', ['update'])
                "
                @click="assingRoleToUser(item.id, item.roles)"
              >
                assign role(s)
              </v-btn>

              <v-btn
                size="small"
                class="mx-2"
                color="purple"
                :disabled="
                  item.roles.some(
                    (role) =>
                      role.name.toLowerCase() == 'Supper Admin'.toLowerCase()
                  ) || !hasPermission('user_management', ['update'])
                "
                @click="
                  assingpermissionsToUser(
                    item.id,
                    item.fname + ' ' + item.lname
                  )
                "
              >
                assign permission(s)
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
                  :disabled="
                    item.roles.some(
                      (role) =>
                        role.name.toLowerCase() == 'Supper Admin'.toLowerCase()
                    ) || !hasPermission('user_management', ['update'])
                  "
                  @click="
                    activeDeactive(
                      item.isActive,
                      item.fname + ' ' + item.lname,
                      item.id
                    )
                  "
                >
                  <v-list-item-title>
                    <v-icon :color="item.isActive == 0 ? 'green' : 'red'" size="small" class="mr-2">
                      {{ item.isActive == 0 ? 'mdi-check-circle' : 'mdi-cancel' }}
                    </v-icon>
                    {{ item.isActive == 0 ? "Activate" : "Deactivate" }}
                  </v-list-item-title>
                </v-list-item>
                
                <v-list-item
                  :disabled="
                    item.roles.some(
                      (role) =>
                        role.name.toLowerCase() == 'Supper Admin'.toLowerCase()
                    ) || !hasPermission('user_management', ['update'])
                  "
                  @click="assingRoleToUser(item.id, item.roles)"
                >
                  <v-list-item-title>
                    <v-icon color="warning" size="small" class="mr-2">mdi-account-key</v-icon>
                    Assign Role(s)
                  </v-list-item-title>
                </v-list-item>
                
                <v-list-item
                  :disabled="
                    item.roles.some(
                      (role) =>
                        role.name.toLowerCase() == 'Supper Admin'.toLowerCase()
                    ) || !hasPermission('user_management', ['update'])
                  "
                  @click="
                    assingpermissionsToUser(
                      item.id,
                      item.fname + ' ' + item.lname
                    )
                  "
                >
                  <v-list-item-title>
                    <v-icon color="purple" size="small" class="mr-2">mdi-lock-open</v-icon>
                    Assign Permission(s)
                  </v-list-item-title>
                </v-list-item>
              </v-list>
            </v-menu>
          </div>
        </template>
      </v-data-table-server>
      <!-- {{ serverItems }} -->

      <!-- user create -->
      <CreateUser
        v-if="userCreate"
        :userCreate="userCreate"
        @user_create_emit="userCreateEmit"
      />

      <!-- AssingRole -->
      <AssingRole
        v-if="userRole"
        :userRole="userRole"
        :selectedUser="selectedUser"
        :selectedUserCurrentRoles="selectedUserCurrentRoles"
        @assidn_role_emit="assingRoleEmit"
      />

      <!-- Assing permissions, Use same role emit-->
      <AssingPermissions
        v-if="userPremissions"
        :userPremissions="userPremissions"
        :selectedUser="selectedUser"
        :selectedUserCurrentPremissions="selectedUserCurrentPremissions"
        :selectedUserName="selectedUserName"
        @assidn_role_emit="assingRoleEmit"
      />
    </v-row>
  </v-container>
</template>

<script setup>
definePageMeta({
  middleware: "admin-auth",
  requiredPermissions: ["user_management"],
});
const { hasPermission } = useAuth();

import CreateUser from "~/components/users/CreateUser.vue";
import AssingRole from "~/components/users/AssingRole.vue";
import AssingPermissions from "~/components/users/AssingPermissions.vue";
import { useDisplay } from 'vuetify';

const { $axios } = useNuxtApp();
const loadingStore = useLoadingStore();
const alertStore = useAlertStore();

const { mobile } = useDisplay();
const isMobile = computed(() => mobile.value);

const userRole = ref(false);
const userCreate = ref(false);

const selectedUser = ref(null);
const selectedUserName = ref(null);
const selectedUserCurrentRoles = ref([]);

const userPremissions = ref(false);
const selectedUserCurrentPremissions = ref([]);

const itemsPerPage = ref(10);
const serverItems = ref([]);
const loading = ref(true);
const totalItems = ref(0);
const search = ref("");

const headers = ref([
  { title: "Name", key: "name", align: "start", sortable: true },
  { title: "Email", key: "email", align: "start", sortable: true },
  { title: "Role(s)", key: "role", align: "start", sortable: true },
  { title: "Status", key: "status", align: "center", sortable: true },
  { title: "Actions", key: "actions", align: "end", sortable: false },
]);

const fetchUsers = async ({ page, itemsPerPage, sortBy }) => {
  try {
    const token = useCookie("access_token");
    const config = useRuntimeConfig();
    const skip = (page - 1) * itemsPerPage;
    const params = new URLSearchParams({
      skip: skip.toString(),
      limit: itemsPerPage.toString(),
    });

    const response = await $fetch(
      `${config.public.apiBase}/user/all/users_with_roles?${params}`,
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
  fetchUsers(options).then(({ items, total }) => {
    serverItems.value = items;

    totalItems.value = total;
    loading.value = false;
  });
};

const activeDeactive = async (val, name, id) => {
  const statusName = val == 0 ? "activate" : "deactivate";
  const masg =
    "\nAre you sure you want to " + statusName + " " + name + "'s account?\n";
  if (confirm(masg)) {
    try {
      loadingStore.start();

      const response = await $axios.put("/user/" + id, {
        isActive: val == 0 ? 1 : 0,
      });
      if (response.status === 200) {
        alertStore.showSuccessAlert("Status updated successfully");
        loadItems({ page: 1, itemsPerPage: itemsPerPage.value, sortBy: [] });
      } else {
        throw new Error("Status update failed");
      }
      loadingStore.stop();
    } catch {
      loadingStore.stop();
      alertStore.showErrorAlert("Status update failed");
    }
  }
};

const assingRoleToUser = (id, croles) => {
  selectedUser.value = id;
  userRole.value = true;
  selectedUserCurrentRoles.value = croles;
};

const assingpermissionsToUser = async (id, name) => {
  try {
    loadingStore.start();
    const response = await $axios.get("/user/roles_permissions/" + id);

    if (response.status === 200) {
      loadingStore.stop();
      selectedUserCurrentPremissions.value = response.data.permissions;
      selectedUserName.value = "Assign permissions to " + name;
      selectedUser.value = id;
      userPremissions.value = true;
    } else {
      throw new Error("Role creation failed");
    }
  } catch {
    alertStore.showErrorAlert("Error loading permissions", "Please try again");
    loadingStore.stop();
  }
};

const userCreateEmit = ({ btn, update_status }) => {
  if (btn == "close") {
    userCreate.value = false;
  }

  if (btn == "create") {
    userCreate.value = !update_status;
    if (update_status) {
      loadItems({ page: 1, itemsPerPage: itemsPerPage.value, sortBy: [] });
    }
  }
};

const assingRoleEmit = () => {
  userRole.value = false;
  userPremissions.value = false;
  loadItems({ page: 1, itemsPerPage: itemsPerPage.value, sortBy: [] });
};
</script>

<style scoped>
@media (max-width: 600px) {
  /* Mobile user name - standard readable size */
  .mobile-user-name {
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
