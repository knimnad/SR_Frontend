<!-- 
 ---------------------------------------------------------------------
 THIS FILE USE FOR BOTH 
          ROLE TO PERMISION ASSIGN 
          USER TO PERMISION ASSIGN 

  When Change Somthing consider abouet it,

  Accoring to where to this component call, change backend APIs

  And also payload

  For ROLE TO PERMISION ASSIGN 
    {
      permission_name_id: permission_id,
      create: false,
      read: true,
      update: false,
      delete: false,
      role_id: props.roleId,
    }

  For USER TO PERMISION ASSIGN 
    {
      permission_name_id: permission_id,
      create: false,
      read: true,
      update: false,
      delete: false,
      user_id: props.roleId,
    }

    When USER TO PERMISION ASSIGN roleId means userID
 ---------------------------------------------------------------------
-->
<template>
  <v-card outlined class="pa-4">
    <div v-for="(module, index) in modules" :key="index" class="mb-4">
      <!-- Main Checkbox -->
      <v-checkbox
        v-model="module.enabled"
        :label="module.name"
        hide-details
        density="compact"
        @change="
          onToggleModule(module);
          selectTopLevelPermisonHandler(module.name_id, module.enabled);
        "
      ></v-checkbox>

      <!-- Sub-permissions -->
      <v-expand-transition>
        <div v-if="module.enabled" class="ml-6">
          <v-checkbox
            v-for="(perm, i) in module.permissions"
            :key="i"
            v-model="perm.value"
            :label="perm.label"
            hide-details
            density="compact"
            @change="
              selectionPermisonHandler(module.name_id, perm.label, perm.value)
            "
          ></v-checkbox>
        </div>
      </v-expand-transition>
    </div>
  </v-card>
</template>

<script setup>
import { ref, onMounted } from "vue";

const props = defineProps({
  roleId: Number | String,
  saveRole: Boolean,
  selectedRoleCurrentPermissions: Array,
  callFrom: String,
});

const emit = defineEmits(["permission_assign_emit"]);

const token = useCookie("access_token");
const config = useRuntimeConfig();

const { $axios } = useNuxtApp();

const alertStore = useAlertStore();

const { data: permissionsList, permissionsListError } = await useFetch(
  `${config.public.apiBase}/permission/all`,
  {
    headers: {
      Authorization: `Bearer ${token.value}`,
    },
  }
);

const modules = ref([]);
const selectedPermissions = ref([]);

const selectTopLevelPermisonHandler = (permission_id, p_value) => {
  if (p_value) {
    selectedPermissions.value.push({
      permission_name_id: permission_id,
      create: false,
      read: true,
      update: false,
      delete: false,
      role_id: props.roleId,
    });
  } else {
    selectedPermissions.value = selectedPermissions.value.filter(
      (perm) => perm.permission_name_id !== permission_id
    );
  }
};

const selectionPermisonHandler = (permission_id, p_lable, p_value) => {
  for (let i = 0; i < selectedPermissions.value.length; i++) {
    if (selectedPermissions.value[i].permission_name_id === permission_id) {
      selectedPermissions.value[i][p_lable.toLowerCase()] = p_value;
      return;
    }
  }
};

onMounted(() => {
  const mergedPermissions = [];

  props.selectedRoleCurrentPermissions.forEach((permission) => {
    const existing = mergedPermissions.find(
      (p) => p.name_id === permission.name_id
    );

    if (existing) {
      // Merge with OR
      existing.create ||= permission.create;
      existing.read ||= permission.read;
      existing.update ||= permission.update;
      existing.delete ||= permission.delete;
    } else {
      // Add new
      const { id, ...rest } = permission;
      mergedPermissions.push(rest);
    }
  });

  for (const module of permissionsList.value) {
    const result = mergedPermissions.find(
      (permission) =>
        permission.name_id.toLowerCase() == module.name_id.toLowerCase()
    );

    if (result) {
      modules.value.push({
        name: result.name,
        name_id: result.name_id,
        enabled: true,
        permissions: [
          { label: "Create", value: result.create },
          { label: "Read", value: result.read },
          { label: "Update", value: result.update },
          { label: "Delete", value: result.delete },
        ],
      });
      selectedPermissions.value.push({
        permission_name_id: result.name_id,
        create: result.create,
        read: result.read,
        update: result.update,
        delete: result.delete,
        role_id: props.roleId,
      });
    } else {
      modules.value.push({
        name: module.name,
        name_id: module.name_id,
        enabled: false,
        permissions: [
          { label: "Create", value: false },
          { label: "Read", value: true },
          { label: "Update", value: false },
          { label: "Delete", value: false },
        ],
      });
    }
  }
});

const onToggleModule = (module) => {
  if (!module.enabled) {
    module.permissions.forEach((perm) => (perm.value = false));
  }
};

const createRole = async () => {
  try {
    const response =
      props.callFrom == "role_to_permissions"
        ? selectedPermissions.value.length > 0
          ? await $axios.post(
              "/role/assigning_permission",
              selectedPermissions.value
            )
          : await $axios.delete("/role/all_permission/" + props.roleId)
        : selectedPermissions.value.length > 0
        ? await $axios.post(
            "/user/assigning_permission",
            selectedPermissions.value.map((item) => {
              const { role_id, ...rest } = item;
              return {
                ...rest,
                user_id: role_id,
              };
            })
          )
        : await $axios.delete("/user/all_permission/" + props.roleId);

    if (response.status === 200) {
      alertStore.showSuccessAlert("Permission assigned successfully");
      emit("permission_assign_emit", {
        btn: false,
        update_status: true,
      });
    } else {
      throw new Error("Role creation failed");
    }
  } catch {
    alertStore.showErrorAlert("Permission assign Error", "Please try again");
    emit("permission_assign_emit", {
      btn: false,
      update_status: false,
    });
  }
};

watch(
  () => props.saveRole,
  async (newVal) => {
    if (newVal) {
      createRole();
    }
  }
);
</script>
