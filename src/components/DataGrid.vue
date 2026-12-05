<script setup lang="ts" generic="T extends object">
import { computed, ref, watch } from 'vue';
import { ArrowDownUp, ChevronLeft, ChevronRight, Search, SlidersHorizontal } from '@lucide/vue';
import type { Column } from '@/lib/viewTypes';
const props=withDefaults(defineProps<{rows:T[];columns:Column<T>[];pageSize?:number;searchable?:boolean;selectable?:boolean;exportable?:boolean;rowKey?:(row:T)=>string}>(),{pageSize:8,searchable:true});
const emit=defineEmits<{export:[rows:T[]]}>();
const query=ref(''),sort=ref(''),direction=ref(1),page=ref(0),hidden=ref<string[]>([]),selected=ref(new Set<string>());
const shown=computed(()=>props.columns.filter(column=>!hidden.value.includes(column.key)));
function keyForRow(row:T){return props.rowKey?.(row)??String(props.rows.indexOf(row));}
const filtered=computed(()=>{
 const keyword=query.value.trim().toLowerCase();
 const rows=keyword?props.rows.filter(row=>props.columns.some(col=>String(col.value?.(row)??'').toLowerCase().includes(keyword))):props.rows;
 const column=props.columns.find(col=>col.key===sort.value);
 if(!column?.value)return rows;
 return [...rows].sort((a,b)=>{
  const x=column.value?.(a)??'',y=column.value?.(b)??'';
  return direction.value*(typeof x==='number'&&typeof y==='number'?x-y:String(x).localeCompare(String(y),undefined,{numeric:true}));
 });
});
const pages=computed(()=>Math.max(1,Math.ceil(filtered.value.length/props.pageSize)));
const visible=computed(()=>filtered.value.slice(page.value*props.pageSize,(page.value+1)*props.pageSize));
watch([query,sort,direction],()=>{page.value=0;});
watch(pages,total=>{page.value=Math.min(page.value,total-1);});
function sortBy(key:string){if(sort.value===key)direction.value*=-1;else{sort.value=key;direction.value=1;}}
function selectPage(event:Event){
 const checked=(event.target as HTMLInputElement).checked;
 for(const row of visible.value){if(checked)selected.value.add(keyForRow(row));else selected.value.delete(keyForRow(row));}
}
function exportRows(){
 const chosen=filtered.value.filter(row=>selected.value.has(keyForRow(row)));
 emit('export',chosen.length?chosen:filtered.value);
}
</script>
<template>
 <div class="data-table">
  <div v-if="searchable||selectable||exportable" class="table-tools">
   <label v-if="searchable" class="search-input"><Search :size="16"/><input v-model="query" aria-label="Search records" placeholder="Search records…"></label>
   <details v-if="selectable" class="menu inline-menu"><summary class="button button-outline button-small"><SlidersHorizontal :size="14"/> Columns</summary><div class="menu-pop"><label v-for="col in columns" :key="col.key"><input v-model="hidden" type="checkbox" :value="col.key"> Hide {{col.label}}</label></div></details>
   <button v-if="exportable" type="button" class="button button-small button-outline" @click="exportRows">Export CSV</button>
  </div>
  <div class="table-scroll"><table><thead><tr>
   <th v-if="selectable"><input type="checkbox" aria-label="Select page" :checked="visible.length>0&&visible.every(row=>selected.has(keyForRow(row)))" @change="selectPage"></th>
   <th v-for="col in shown" :key="col.key" :aria-sort="sort===col.key?(direction===1?'ascending':'descending'):undefined"><button v-if="col.value" type="button" @click="sortBy(col.key)">{{col.label}} <ArrowDownUp :size="12"/></button><template v-else>{{col.label}}</template></th>
  </tr></thead><tbody><tr v-for="row in visible" :key="keyForRow(row)">
   <td v-if="selectable"><input v-model="selected" type="checkbox" :value="keyForRow(row)" :aria-label="'Select '+keyForRow(row)"></td>
   <td v-for="col in shown" :key="col.key"><slot :name="col.key" :row="row" :value="col.value?.(row)">{{col.value?.(row)}}</slot></td>
  </tr></tbody></table></div>
  <div v-if="!filtered.length" class="empty">No records match these filters.</div>
  <footer class="table-footer"><span>{{filtered.length}} records <template v-if="selected.size"> · {{selected.size}} selected</template></span><div><button class="button button-outline button-icon" type="button" aria-label="Previous page" :disabled="page===0" @click="page--"><ChevronLeft :size="15"/></button><span>{{page+1}} / {{pages}}</span><button class="button button-outline button-icon" type="button" aria-label="Next page" :disabled="page+1>=pages" @click="page++"><ChevronRight :size="15"/></button></div></footer>
 </div>
</template>
