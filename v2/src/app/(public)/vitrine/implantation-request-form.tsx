"use client";

import {startTransition,useActionState,useEffect,useId,useRef,type FormEvent,type ReactNode} from "react";
import {submitBrandInterest,submitBrandInterestInline,type ImplantationRequestState} from "./actions";

type Field=keyof NonNullable<ImplantationRequestState["fields"]>;
const initialState:ImplantationRequestState={};

export function ImplantationRequestForm({children,className}:{children:ReactNode;className?:string}){
 const [state,dispatch,pending]=useActionState(submitBrandInterestInline,initialState);
 const form=useRef<HTMLFormElement>(null);
 const summary=useRef<HTMLDivElement>(null);
 const submitting=useRef(false);
 const errorId=useId();
 const fields=Object.entries(state.fields??{}) as [Field,string][];
 const controls=(name:Field)=>Array.from(form.current?.querySelectorAll<HTMLElement>('[name="'+name+'"]:not([type=hidden])')??[]);

 useEffect(()=>{
   if(!pending)submitting.current=false;
 },[pending,state]);

 useEffect(()=>{
   if(!state.message)return;
   summary.current?.focus();
   const restore:(()=>void)[]=[];
   for(const name of Object.keys(state.fields??{}) as Field[]){
     for(const control of form.current?.querySelectorAll<HTMLElement>('[name="'+name+'"]:not([type=hidden])')??[]){
       const invalid=control.getAttribute("aria-invalid");
       const describedBy=control.getAttribute("aria-describedby");
       control.setAttribute("aria-invalid","true");
       control.setAttribute("aria-describedby",[describedBy,errorId+"-"+name].filter(Boolean).join(" "));
       restore.push(()=>{
         if(invalid===null)control.removeAttribute("aria-invalid");else control.setAttribute("aria-invalid",invalid);
         if(describedBy===null)control.removeAttribute("aria-describedby");else control.setAttribute("aria-describedby",describedBy);
       });
     }
   }
   return ()=>restore.forEach(fn=>fn());
 },[errorId,state]);

 function submit(event:FormEvent<HTMLFormElement>){
   // A native React action resets uncontrolled controls on return. Dispatch manually so a rejected
   // request leaves the input values and the selection component's local state untouched.
   event.preventDefault();
   if(submitting.current||pending)return;
   const data=new FormData(event.currentTarget);
   submitting.current=true;
   startTransition(()=>dispatch(data));
 }

 function focusField(name:Field){
   const control=controls(name)[0];
   if(!control)return;
   for(let node=control.parentElement;node&&node!==form.current;node=node.parentElement){
     if(node instanceof HTMLDetailsElement)node.open=true;
   }
   control.focus();
 }

 return <form ref={form} onSubmit={submit} action={submitBrandInterest} noValidate className={className}>
   <p role="status" className={pending?"mb-4 text-sm font-medium text-[var(--catalogue-link)]":"sr-only"}>{pending?"Envoi de la demande…":""}</p>
   {state.message&&<div ref={summary} tabIndex={-1} role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
     <p className="font-semibold">{state.message}</p>
     {fields.length>0&&<ul className="mt-2 list-disc space-y-1 ps-4">{fields.map(([name,message])=><li id={errorId+"-"+name} key={name}>
       {name==="implantation_product_id"?message:<button type="button" className="text-left underline underline-offset-2" onClick={()=>focusField(name)}>{message}</button>}
     </li>)}</ul>}
   </div>}
   <fieldset disabled={pending} aria-busy={pending} className="m-0 min-w-0 border-0 p-0">{children}</fieldset>
 </form>;
}
