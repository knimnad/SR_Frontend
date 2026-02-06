<template>
  <v-app id="inspire">
    <!-- App Bar for mobile -->
    <v-app-bar v-if="$vuetify.display.mobile" color="primary" elevation="2">
      <v-toolbar-title class="font-weight-bold text-body-1">{{ pageTitle }}</v-toolbar-title>
      <v-spacer></v-spacer>
      <v-app-bar-nav-icon @click="drawer = !drawer"></v-app-bar-nav-icon>
    </v-app-bar>

    <v-navigation-drawer v-model="drawer" :location="$vuetify.display.mobile ? 'right' : 'left'">
      <v-sheet class="pa-4" color="grey-lighten-4" justify="center" align="center" translate="no">
        <v-avatar class="mb-4" color="grey-darken-1" size="90">
          <v-img v-if="user?.userData.profilePic != ''" alt="Avatar" :src="user?.userData.profilePic"></v-img>
          <v-img v-else alt="Avatar" src="/images/placeholder-image-person-jpg-1.webp"></v-img>
        </v-avatar>

        <h3>{{ user?.userData.fname }} {{ user?.userData.lname }}</h3>
        <p>{{ user?.userData.email }}</p>
      </v-sheet>

      <v-divider></v-divider>

      <v-list>
        <template v-for="item in navItems" :key="item.key">
          <v-list-item
            v-if="item.type === 'link'"
            :prepend-icon="item.icon"
            :title="item.text"
            :to="item.path"
            link
            :active="activeRoute(item.path)"
          ></v-list-item>

          <v-list-group v-else v-model="salariesOpen">
            <template #activator="{ props }">
              <v-list-item
                v-bind="props"
                prepend-icon="mdi-account-cash"
                title="Salaries"
                :active="route.path.startsWith('/voffice/salaries')"
              ></v-list-item>
            </template>
            <v-list-item
              v-for="salary in salaryLinks"
              :key="salary.path"
              :title="salary.text"
              :to="salary.path"
              link
              :active="activeRoute(salary.path)"
            ></v-list-item>
          </v-list-group>
        </template>

        <v-spacer></v-spacer>
        <v-list-item prepend-icon="mdi-logout" title="Logout" @click="handleLogout" class="mt-auto"></v-list-item>
      </v-list>
    </v-navigation-drawer>

    <v-main>
      <v-container class="py-0 px-0" fluid>
        <NuxtPage />
      </v-container>
    </v-main>
  </v-app>
</template>

<script setup>
import { ref, computed, watch, onMounted } from "vue";
const { logout, user, hasPermission } = useAuth();
const drawer = ref(true);
const route = useRoute();

const pageTitle = computed(() => {
  const path = route.path;
  if (path === '/voffice') return 'Dashboard';
  if (path === '/voffice/users') return 'User Management';
  if (path === '/voffice/attendances') return 'Attendance Management';
  if (path === '/voffice/employees') return 'Employee Management';
  if (path === '/voffice/operations') return 'Operation Management';
  if (path === '/voffice/loans') return 'Loan Management';
  if (path === '/voffice/salaries') return 'Employee Salaries';
  if (path.startsWith('/voffice/salaries/reports')) return 'Salary Reports';
  if (path === '/voffice/orders') return 'Order Management';
  if (path === '/voffice/stocks') return 'Stock Management';
  if (path.startsWith('/voffice/settings')) return 'Settings';
  return 'Uruwala State';
});

//last item for permissions handle
const adminLinks = ref([
  ["mdi-view-dashboard", "Dashboard", "/voffice", "dashboard"],

  [
    "mdi-account-multiple",
    "User Management",
    "/voffice/users",
    "user_management",
  ],

  [
    "mdi-format-list-checks",
    "Attendances",
    "/voffice/attendances",
    "attendance_management",
  ],

  [
    "mdi-account-hard-hat",
    "Employees",
    "/voffice/employees",
    "employee_management",
  ],

  [
    "mdi-sitemap",
    "Operations",
    "/voffice/operations",
    "operation_management",
  ],

  [
    "mdi-credit-card-multiple",
    "Loans",
    "/voffice/loans",
    "loan_management"
  ],

  [
    "mdi-cart-outline",
    "Order Management",
    "/voffice/orders",
    "order_management",
  ],

  [
    "mdi-file-table-box-multiple-outline",
    "Stock Management",
    "/voffice/stocks",
    "attendance_management",
  ],

  ["mdi-cog", "Settings", "/voffice/settings", "settings"],
]);

const navItems = ref([]);
const salaryLinks = ref([]);
const salariesOpen = ref(route.path.startsWith("/voffice/salaries"));


const salaryEntries = [
  {
    text: "Employee Salaries",
    path: "/voffice/salaries",
    permission: "salary_management",
  },
  {
    text: "Salary Reports",
    path: "/voffice/salaries/reports",
    permission: "salary_management",
  },
];

for (const entry of salaryEntries) {
  if (hasPermission(entry.permission, ["read"])) {
    salaryLinks.value.push(entry);
  }
}

for (const link of adminLinks.value) {
  if (link.length >= 3 && hasPermission(link[3], ["read"])) {
    navItems.value.push({
      type: "link",
      key: `link-${link[2]}`,
      icon: link[0],
      text: link[1],
      path: link[2],
    });
  }

  if (link[2] === "/voffice/loans" && salaryLinks.value.length) {
    navItems.value.push({
      type: "salary-group",
      key: "salary-group",
    });
  }
}


const activeRoute = (path) => {
  if (path == route.path) {
    return true;
  } else {
    const parts = route.path.split("/");
    if (parts.length >= 4) {
      parts.pop();
      const basePath = parts.join("/");

      if (basePath == path) {
        return true;
      } else {
        return false;
      }
    }
    return false;
  }
};

watch(
  () => route.path,
  (path) => {
    if (path.startsWith("/voffice/salaries")) {
      salariesOpen.value = true;
    }
  }
);

const handleLogout = async () => {
  try {
    await logout();
  } catch (error) {
    console.error('Logout failed:', error);
    // Even if logout API fails, redirect to login
    await navigateTo("/auth/login");
  }
};

onMounted(() => {
  if (user.value == null) {
    return navigateTo("/auth/login");
  }
});
</script>

<style scoped>
:deep(.v-toolbar-title__placeholder) {
  overflow: visible !important;
  text-overflow: unset !important;
}
</style>
