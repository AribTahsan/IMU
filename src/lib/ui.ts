import { ref, watch } from 'vue';
import type { Theme } from './demo';

function readTheme(): Theme {
 try {
   const theme=localStorage.getItem('theme');
   if(theme==='dark'||theme==='light'||theme==='system')return theme;
 } catch {/* default theme */}
 return 'light';
}
export const theme=ref<Theme>(readTheme());
const system=window.matchMedia('(prefers-color-scheme: dark)');
function applyTheme(){
 document.documentElement.classList.toggle('dark',theme.value==='dark'||(theme.value==='system'&&system.matches));
}
watch(theme,value=>{applyTheme();try{localStorage.setItem('theme',value);}catch{/* in-memory preference */}});
system.addEventListener('change',applyTheme);
applyTheme();
export const message=ref<{text:string;error:boolean}|null>(null);
let timer:ReturnType<typeof setTimeout>|undefined;
export function notify(text:string,error=false){
 message.value={text,error};
 clearTimeout(timer);
 timer=setTimeout(()=>{message.value=null;},4200);
}
export function attempt(operation:()=>void){try{operation();}catch(error){notify(error instanceof Error?error.message:'Unable to update the demo record.',true);}}
