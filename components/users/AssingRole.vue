<template>
  <v-col cols="12" md="6">
    <v-dialog
      transition="dialog-top-transition"
      width="auto"
      v-model="userRole"
      persistent
      min-width="450px"
      class="pa-3"
    >
      <template v-slot:default="{ isActive }">
        <v-card>
          <v-toolbar title="Assign Role(s)"></v-toolbar>
          <v-card-text class="py-6 px-3">
            <v-select
              v-model="selectedRoleIds"
              :items="roles"
              item-title="name"
              item-value="id"
              label="Select Roles"
              multiple
              chips
              return-object
            ></v-select>
          </v-card-text>
          <v-card-actions class="justify-end">
            <v-btn color="primary" text="Assign" @click="saveRoles"></v-btn>
            <v-btn
              color="warning"
              text="Close"
              @click="
                isActive.value = false;
                emit('assidn_role_emit');
              "
            ></v-btn>
          </v-card-actions>
        </v-card>
      </template>
    </v-dialog>
  </v-col>
</template>

<script setup>
import { ref, onMounted } from "vue";

const props = defineProps({
  userRole: Boolean,
  selectedUser: String,
  selectedUserCurrentRoles: Array,
});

const emit = defineEmits(["assidn_role_emit"]);

const userRole = ref(props.userRole);
const selectedRoleIds = ref([]);
const roles = ref([]);

const token = useCookie("access_token");
const config = useRuntimeConfig();

const { $axios } = useNuxtApp();

const alertStore = useAlertStore();

const { data: allRoles, allRolesError } = await useFetch(
  `${config.public.apiBase}/role/all`,
  {
    headers: {
      Authorization: `Bearer ${token.value}`,
    },
  }
);

const saveRoles = async () => {
  let roleToUser = [];

  for (const element of selectedRoleIds.value) {
    roleToUser.push({
      user_id: props.selectedUser,
      role_id: element.id,
    });
  }

  try {
    const response =
      roleToUser.length > 0
        ? await $axios.post("/user/assigning_role", roleToUser)
        : await $axios.delete("/user/all_roles/" + props.selectedUser);

    if (response.status === 200) {
      alertStore.showSuccessAlert("Role assigned successfully");
      emit("assidn_role_emit");
    } else {
      throw new Error("Role creation failed");
    }
  } catch {
    alertStore.showErrorAlert("Role assign Error", "Please try again");
  }
};

onMounted(() => {
  for (const role of allRoles.value) {
    if (role.name.toLowerCase() != "Supper Admin".toLowerCase()) {
      roles.value.push(role);
    }
  }

  for (const crole of props.selectedUserCurrentRoles) {
    if (crole.name.toLowerCase() != "Supper Admin".toLowerCase()) {
      selectedRoleIds.value.push(crole);
    }
  }
});
</script>
