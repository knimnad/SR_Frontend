<template>
  <!-- assing permision -->
  <v-dialog
    transition="dialog-top-transition"
    width="auto"
    min-width="450px"
    v-model="userPremissions"
    persistent
    scrollable
  >
    <template v-slot:default="{ isActive }">
      <v-card>
        <v-toolbar :title="selectedUserName"></v-toolbar>

        <v-card-text class="py-6 px-3">
          <!-- This is use for assing permision to user as well -->
          <AssingPermisonToRole
              :roleId="selectedUserId"
              :saveRole="saveUserPermissions"
              :selectedRoleCurrentPermissions="selectedUserCurrentPremissions"
              callFrom="user_to_permissions"
              @permission_assign_emit="permissionAssignEmit"
            />
        </v-card-text>

        <v-card-actions class="justify-end">
          <v-btn
            color="primary"
            text="Assign"
            @click="saveUserPermissions = true"
          ></v-btn>
          <v-btn
            color="warning"
            text="Close"
            @click="
              isActive.value = false;
              saveUserPermissions = false;
              selectedRoleName = null;
              selectedUserId = null;
              emit('assidn_role_emit');
            "
          ></v-btn>
        </v-card-actions>
      </v-card>
    </template>
  </v-dialog>
</template>
<script setup>
import { ref, onMounted } from "vue";

import AssingPermisonToRole from "~/components/settings/access_controle/AssingPermisonToRole.vue";

const props = defineProps({
  userPremissions: Boolean,
  selectedUser: String,
  selectedUserCurrentPremissions: Array,
  selectedUserName: String,
  selectedUser:String,
});

const emit = defineEmits(["assidn_role_emit"]);

const userPremissions = ref(props.userPremissions)

const selectedUserName = ref(props.selectedUserName);

const assingPermissions = ref(false);
const selectedRoleName = ref(null);
const selectedUserId = ref(props.selectedUser);
const saveUserPermissions = ref(false);
const selectedUserCurrentPermissions = ref([]);

const permissionAssignEmit = ({ btn, update_status }) => {
//   saveRolePermissions.value = btn;
  if (update_status) {
    assingPermissions.value = false;
    emit('assidn_role_emit');
  }
};
</script>
