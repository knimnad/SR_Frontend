<template>
    <v-container class="fill-height d-flex" fluid>
        <v-row justify="center" align="center" class="mt-10 fill-height">
            <v-col cols="12" sm="8" md="4">
                <v-card class="pa-6">
                    <v-card-title class="text-h5 text-center">
                        <v-img src="/images/PPA_Logo-removebg.png"></v-img>

                    </v-card-title>

                    <v-card-text>
                        <v-form ref="form">
                            <v-text-field label="First Name" v-model="fname" type="text" required
                                prepend-inner-icon="mdi-account" :rules="[rules.required]" />
                            <v-text-field label="Last Name" v-model="lname" type="text" required
                                prepend-inner-icon="mdi-account" :rules="[rules.required]" />
                            <v-text-field label="Email" v-model="email" type="email" required
                                prepend-inner-icon="mdi-email" :rules="[rules.required, rules.email]" />
                            <v-text-field label="Password" v-model="password" type="password" required
                                prepend-inner-icon="mdi-lock" :rules="[rules.required]" />
                            <v-text-field label="Confirm Password" v-model="cpassword" type="password" required
                                prepend-inner-icon="mdi-lock" :rules="[rules.required, rules.cpassword]" />

                            <v-btn :loading="isLoading" @click="register" block color="primary" class="my-4">
                                Sign Up
                            </v-btn>
                            <v-divider class="my-4" />

                            <v-btn block variant="outlined" color="secondary" @click="goToLogin">
                                Login
                            </v-btn>
                        </v-form>
                    </v-card-text>
                </v-card>
            </v-col>
        </v-row>
    </v-container>
</template>

<script setup >
import { ref } from 'vue'
const { $axios } = useNuxtApp()
const router = useRouter()
const loadingStore = useLoadingStore()

const email = ref(null)
const password = ref(null)
const cpassword = ref(null)
const fname = ref(null)
const lname = ref(null)
const error = ref('')
const isLoading = ref(false)
const form = ref();

const rules = {
    required: (value) => !!value || 'Required.',
    email: (value) => /.+@.+\..+/.test(value) || 'E-mail must be valid',
    password: (value) => value === cpassword.value || 'Passwords must match',
    cpassword: (value) => value === password.value || 'Passwords must match',
};

const register = async () => {
    const { valid } = await form.value.validate();
    if (valid) {

        try {
            loadingStore.start()
            isLoading.value = true
            const response = await $axios.post('/auth/register', {
                "email": email.value,
                "fname": fname.value,
                "lname": lname.value,
                "password": password.value,
            });
            if (response.status == 200) {
                goToLogin();
            }

            console.log("response.status")
            console.log(response.status)
            isLoading.value = false
            loadingStore.stop()

        } catch (error) {
            console.error('Error:', error)
            isLoading.value = false
            loadingStore.stop()

        }
    }
}

const goToLogin = () => {
    router.push('/auth/login')
}

</script>
