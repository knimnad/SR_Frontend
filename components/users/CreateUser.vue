<template>
  <v-col cols="12" md="6">
    <v-dialog
      transition="dialog-top-transition"
      width="auto"
      v-model="userCreate"
      persistent
    >
      <template v-slot:default="{ isActive }">
        <v-card>
          <v-toolbar title="Create a User"></v-toolbar>

          <v-card-text class="text-h2 py-6 px-3">
            <v-form ref="formRef">
              <v-col>
                <v-text-field
                  width="440px"
                  v-model="userData.fname"
                  :rules="[(v) => !!v || 'First name is required']"
                  label="First Name"
                  required
                ></v-text-field>
                <v-text-field
                  width="440px"
                  v-model="userData.lname"
                  :rules="[(v) => !!v || 'Last name is required']"
                  label="Last Name"
                  required
                ></v-text-field>
                <v-text-field
                  width="440px"
                  v-model="userData.email"
                  :rules="[
                    (value) => {
                      if (value) return true;

                      return 'E-mail is required.';
                    },
                    (value) => {
                      if (/.+@.+\..+/.test(value)) return true;

                      return 'E-mail must be valid.';
                    },
                  ]"
                  label="Email"
                  required
                ></v-text-field>
              </v-col>
            </v-form>
          </v-card-text>

          <v-card-actions class="justify-end">
            <v-btn
              color="primary"
              text="Create"
              @click="createUserOnDb"
              :disabled="!hasPermission('user_management', ['create'])"
            ></v-btn>
            <v-btn
              color="warning"
              text="Close"
              @click="
                isActive.value = false;
                modelClose();
              "
            ></v-btn>
          </v-card-actions>
        </v-card>
      </template>
    </v-dialog>
  </v-col>
</template>
<script setup>
const { hasPermission } = useAuth();
const { $axios } = useNuxtApp();
const loadingStore = useLoadingStore();
const alertStore = useAlertStore();

const props = defineProps({
  userCreate: Boolean,
});

const emit = defineEmits(["user_create_emit"]);

const userCreate = ref(props.userCreate);
const formRef = ref(null);

const userData = ref({
  email: null,
  fname: null,
  lname: null,
  type: "admin",
  password: "userpw"
});

const createUserOnDb = async () => {
  try {
    const { valid } = await formRef.value.validate();
    if (!valid) return;
    loadingStore.start();

    const response = await $axios.post("/user", userData.value);
    if (response.status === 200) {
      alertStore.showSuccessAlert("User created successfully");
      emit("user_create_emit", {
        btn: "create",
        update_status: true,
      });
    } else {
      throw new Error("User creation failed");
    }
    loadingStore.stop();
  } catch (error){
    loadingStore.stop();
    alertStore.showErrorAlert(
      "User creation failed",
      "This email is already exist on this system please try again with another email"
    );
  }
};

const modelClose = () => {
  emit("user_create_emit", {
    btn: "close",
    update_status: true,
  });
};
</script>
