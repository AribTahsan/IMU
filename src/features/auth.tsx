'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Sparkles } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Brand, Button, Demo, Field, Overlay } from '@/components/shared';
import { PerformancePanel } from '@/features/dashboard';
import { useClient } from '@/lib/store';
const loginSchema=z.object({email:z.email('Enter a valid email address.'),password:z.string().min(8,'Use at least 8 characters.'),remember:z.boolean().optional(),terms:z.boolean().optional(),name:z.string().optional()});
const registerSchema=loginSchema.extend({name:z.string().trim().min(2,'Enter your name.'),terms:z.boolean().refine(v=>v,'Acknowledge the demo terms to continue.')});
const resetSchema=z.object({email:z.email('Enter a valid email address.'),password:z.string().optional(),remember:z.boolean().optional(),terms:z.boolean().optional(),name:z.string().optional()});
type Fields={email:string;password?:string;remember?:boolean;terms?:boolean;name?:string};
export function Auth({mode}:{mode:'login'|'register'|'forgot'}){
 return <AuthForm key={mode} mode={mode}/>;
}
function AuthForm({mode}:{mode:'login'|'register'|'forgot'}){
 const router=useRouter(),[show,setShow]=useState(false),[submitted,setSubmitted]=useState(false),[legal,setLegal]=useState('');
 const ready=useClient();
 const schema=mode==='register'?registerSchema:mode==='forgot'?resetSchema:loginSchema;
 const {register,handleSubmit,formState:{errors,isSubmitting}}=useForm<Fields>({resolver:zodResolver(schema) as import('react-hook-form').Resolver<Fields>,defaultValues:{email:'',password:'',name:'',remember:false,terms:false}});
 const title=mode==='register'?'Set up your demo workspace':mode==='forgot'?'Reset demo password':'Welcome back';
 async function submit(values:Fields){
  await new Promise(resolve=>setTimeout(resolve,300));
  if(mode==='forgot'){setSubmitted(true);return;}
  if(mode==='login'&&values.remember){try{localStorage.setItem('imu-remember-demo','yes');}catch{/* demo preference */}}
  router.push(mode==='register'?'/onboarding':'/dashboard');
 }
 return <div className="auth-page"><div className="auth-form-side"><Brand/><div className="auth-main"><Demo/><h1>{title}</h1><p>{mode==='register'?'Explore IMU using fictional business records.':mode==='forgot'?'Preview the password reset experience.':'Sign in to preview the IMU business workspace.'}</p>
 {submitted?<div className="detail-body"><p role="status">Reset request simulated. This demo does not send email.</p><Button asChild><Link href="/login">Return to sign in</Link></Button></div>:<form noValidate className="detail-body" onSubmit={handleSubmit(submit)}>
 {mode==='register'&&<Field label="Full name" error={errors.name?.message}><input autoComplete="name" placeholder="Your name" {...register('name')}/></Field>}
 <Field label="Email" error={errors.email?.message}><input type="email" aria-label="Email" aria-invalid={!!errors.email} autoComplete="email" disabled={!ready} placeholder="you@example.com" {...register('email')}/></Field>
 {mode!=='forgot'&&<Field label="Password" error={errors.password?.message}><span className="password-field"><input type={show?'text':'password'} autoComplete={mode==='register'?'new-password':'current-password'} placeholder="At least 8 characters" {...register('password')}/><Button type="button" size="icon" variant="ghost" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(!show)}>{show?<EyeOff size={17}/>:<Eye size={17}/>}</Button></span></Field>}
 {mode==='login'&&<div className="auth-options"><label><input type="checkbox" {...register('remember')}/> Remember demo preference</label><Link className="text-link" href="/forgot-password">Forgot password?</Link></div>}
 {mode==='register'&&<div><label><input type="checkbox" {...register('terms')}/> I acknowledge the demo terms and privacy information.</label>{errors.terms&&<p role="alert" className="negative">{errors.terms.message}</p>}<Button type="button" size="small" variant="ghost" onClick={()=>setLegal('Demo terms and privacy')}>Read terms and privacy</Button></div>}
 <Button type="submit" disabled={!ready||isSubmitting}>{mode==='register'?'Continue to onboarding':mode==='login'?'Sign in to demo':'Simulate reset request'}<ArrowRight size={16}/></Button>
 </form>}
 <Button className="spaced" variant="outline" asChild><Link href="/dashboard">Open sample business</Link></Button>
 <p className="auth-switch">{mode==='login'?'New to IMU? ':''}<Link className="text-link" href={mode==='login'?'/register':'/login'}>{mode==='login'?'Create demo profile':'Back to sign in'}</Link></p></div><small>IMU · Smart Business. Less Waste. Lower Emissions.</small></div>
 <div className="auth-preview"><span className="landing-pill"><Sparkles size={15}/> BUSINESS INTELLIGENCE</span><h2>A clearer view of your business.</h2><p>Explore demand, profitability, and inventory in one connected demo.</p><div className="auth-chart"><PerformancePanel preview/></div></div>
 <Overlay open={!!legal} onOpenChange={o=>{if(!o)setLegal('');}} title={legal} description="For the simulated IMU workspace"><p>Use fictional details in this demo. Profile and activity changes stay in your browser. Sign-in forms do not store or transmit passwords.</p></Overlay></div>;
}
