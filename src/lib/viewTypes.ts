export type Column<T> = {key:string;label:string;value?:(row:T)=>string|number};
export type Point = {label:string;[key:string]:string|number|null|[number,number]};
export type Series = {key:string;name:string;color?:string;type?:'line'|'area'|'bar'|'band';dashed?:boolean};
