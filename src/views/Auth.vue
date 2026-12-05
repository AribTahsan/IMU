<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ArrowRight, Eye, EyeOff, FlaskConical, Sparkles } from '@lucide/vue';
import { z } from 'zod';
import ImuBrand from '@/components/ImuBrand.vue';
import PerformancePanel from '@/components/PerformancePanel.vue';
import UiDialog from '@/components/UiDialog.vue';
const props=defineProps<{mode:'login'|'register'|'forgot-password'}>();
const router=useRouter(),show=ref(false),submitted=ref(false),busy=ref(false),legal=ref(false);
const errors=ref<Record<string,string>>({});
const title=computed(()=>props.mode==='register'?'Set up your demo workspace':props.mode==='forgot-password'?'Reset demo password':'Welcome back');
async function submit(event:SubmitEvent){
 const form=new FormData(event.currentTarget as HTMLFormElement);
 errors.value={};
 if(!z.email().safeParse(String(form.get('email')??'').trim()).success)errors.value.email='Enter a valid email address.';
 if(props.mode!=='forgot-password'&&String(form.get('password')??'').length<8)errors.value.password='Use at least 8 characters.';
 if(props.mode==='register'){
  if(String(form.get('name')??'').trim().length<2)errors.value.name='Enter your name.';
  if(!form.has('terms'))errors.value.terms='Acknowledge the demo terms to continue.';
 }
 if(Object.keys(errors.value).length)return;
 busy.value=true;
 await new Promise(resolve=>setTimeout(resolve,260));
 busy.value=false;
 if(props.mode==='forgot-password'){submitted.value=true;return;}
 if(props.mode==='login'&&form.has('remember')){try{localStorage.setItem('imu-remember-demo','yes');}catch{/* optional browser preference */}}
 await router.push(props.mode==='register'?'/onboarding':'/dashboard');
}
</script>
<template>
 <div class="auth-page"><section class="auth-form-side"><ImuBrand/><div class="auth-main"><span class="badge tone-demo"><FlaskConical :size="12"/> Demo mode</span><h1>{{title}}</h1><p>{{mode==='register'?'Explore IMU using fictional business records.':mode==='forgot-password'?'Preview the password reset experience.':'Sign in to preview the IMU business workspace.'}}</p>
 <div v-if="submitted" class="detail-body"><p role="status">Reset request simulated. This demo does not send email.</p><RouterLink to="/login" class="button button-primary">Return to sign in</RouterLink></div>
 <form v-else class="detail-body" novalidate @submit.prevent="submit"><label v-if="mode==='register'" class="field">Full name<input name="name" autocomplete="name" placeholder="Your name"><small v-if="errors.name" role="alert">{{errors.name}}</small></label><label class="field">Email<input name="email" type="email" aria-label="Email" :aria-invalid="!!errors.email" autocomplete="email" placeholder="you@example.com"><small v-if="errors.email" role="alert">{{errors.email}}</small></label>
 <label v-if="mode!=='forgot-password'" class="field">Password<span class="password-field"><input name="password" :type="show?'text':'password'" :autocomplete="mode==='register'?'new-password':'current-password'" placeholder="At least 8 characters"><button type="button" class="button button-icon button-ghost" :aria-label="show?'Hide password':'Show password'" @click="show=!show"><EyeOff v-if="show" :size="17"/><Eye v-else :size="17"/></button></span><small v-if="errors.password" role="alert">{{errors.password}}</small></label>
 <div v-if="mode==='login'" class="auth-options"><label><input type="checkbox" name="remember"> Remember demo preference</label><RouterLink class="text-link" to="/forgot-password">Forgot password?</RouterLink></div>
 <div v-if="mode==='register'"><label><input type="checkbox" name="terms"> I acknowledge the demo terms and privacy information.</label><p v-if="errors.terms" role="alert" class="negative">{{errors.terms}}</p><button type="button" class="button button-ghost button-small" @click="legal=true">Read terms and privacy</button></div>
 <button class="button button-primary" type="submit" :disabled="busy">{{mode==='register'?'Continue to onboarding':mode==='login'?'Sign in to demo':'Simulate reset request'}}<ArrowRight :size="16"/></button></form>
 <RouterLink to="/dashboard" class="button button-outline spaced">Open sample business</RouterLink><p class="auth-switch"><template v-if="mode==='login'">New to IMU? </template><RouterLink class="text-link" :to="mode==='login'?'/register':'/login'">{{mode==='login'?'Create demo profile':'Back to sign in'}}</RouterLink></p></div><small>IMU · Smart Business. Less Waste. Lower Emissions.</small></section>
 <section class="auth-preview"><span class="landing-pill"><Sparkles :size="15"/> BUSINESS INTELLIGENCE</span><h2>A clearer view of your business.</h2><p>Explore demand, profitability, and inventory in one connected demo.</p><div class="auth-chart"><PerformancePanel preview/></div></section>
 <UiDialog :open="legal" title="Demo terms and privacy" description="For the simulated IMU workspace" @close="legal=false"><p>Use fictional details in this demo. Profile and activity changes stay in your browser. Sign-in forms do not store or transmit passwords.</p></UiDialog></div>
</template>
