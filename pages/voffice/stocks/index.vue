<template>
  <v-container fluid class="pa-6">
    <div class="text-h6 text-sm-h4 font-weight-bold pb-4 d-none d-sm-block">Stock Management</div>

    <v-row>
      <v-col cols="12">
        <v-row dense>
          <v-col
            v-for="(item, index) in settingsWithPermissionsHandle"
            :key="index"
            cols="12"
            md="6"
            lg="4"
          >
            <v-card
              outlined
              class="hoverable ma-2"
              @click="navigateTo(item.route)"
              
            >
              <v-card-title>
                <v-icon left>{{ item.icon }}</v-icon>
                {{ item.name }}
              </v-card-title>
              <v-card-subtitle>
                {{ item.description }}
              </v-card-subtitle>
              <v-card-actions>
                <v-btn text @click.stop="navigateTo(item.route)">Manage</v-btn>
              </v-card-actions>
            </v-card>
          </v-col>
        </v-row>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
definePageMeta({
  middleware: "admin-auth",
  requiredPermissions: ["settings"],
});
const { hasPermission } = useAuth();

const settings = [
  {
    name: "Cinnamon Stocks",
    description: "Manage cinaamon stocks",
    icon: "mdi-lock-outline",
    route: "/voffice/stocks/cinnamon/stock",
    acess_control_id: "attendance_management",
  },
//   {
//     name: "EPF Configurations",
//     description: "Add or edit EPF value rates.",
//     icon: "mdi-account-badge-outline",
//     route: "/voffice/settings/epf-config-control",
//     acess_control_id: "epf_config_control",
//   },
];

const settingsWithPermissionsHandle = computed(() => {
  const tempSetting = []
  settings.forEach(element => {
    if(hasPermission(element.acess_control_id, ['read'])){
      tempSetting.push(element)
    }
  });
  return tempSetting;
})

const navigateTo = (path) => {
  useRouter().push(path);
};
</script>
