import * as React from 'react';
import type { ComponentPropsWithoutRef } from 'react';
export function FacetSurface({className='', ...props}:ComponentPropsWithoutRef<'section'>){return <section {...props} className={`facet-surface ${className}`}/>;}
export function FacetAction({primary=false,className='',...props}:ComponentPropsWithoutRef<'button'>&{primary?:boolean}){return <button type="button" {...props} data-primary={primary?true:undefined} className={`facet-action ${className}`}/>;}
export function FacetRoot({className='',...props}:ComponentPropsWithoutRef<'div'>){return <div {...props} className={`koa-facet ${className}`}/>;}

export function FacetHero({className='',...props}:ComponentPropsWithoutRef<'section'>){return <section {...props} className={`facet-hero ${className}`}/>;}
export function FacetHeroCopy({className='',...props}:ComponentPropsWithoutRef<'div'>){return <div {...props} className={`facet-hero-copy ${className}`}/>;}
export function FacetEyebrow({className='',...props}:ComponentPropsWithoutRef<'p'>){return <p {...props} className={`facet-eyebrow ${className}`}/>;}
export function FacetTileIcon({className='',...props}:ComponentPropsWithoutRef<'span'>){return <span {...props} className={`facet-tile-icon ${className}`}/>;}
export function FacetSpecimen({className='',...props}:ComponentPropsWithoutRef<'figure'>){return <figure {...props} className={`facet-specimen ${className}`}/>;}
/** Approved reference sculpture; illustration, never a graph or new logo. */
export function FacetKristal({label='An optical crystal sculpture, a visual metaphor for a Kristal; not a knowledge graph'}:{label?:string}){
 const prefix=React.useId().replace(/[^a-zA-Z0-9_-]/g,'_');
 return (<svg className="facet-specimen-art" viewBox="0 0 620 360" role="img" aria-label={label}><defs>
<linearGradient id={`${prefix}-base-metal`} x1="0" y1="0" x2="0.4" y2="1"><stop stopColor="#aebabb"/><stop offset=".28" stopColor="#657477"/><stop offset="1" stopColor="#333e42"/></linearGradient>
<linearGradient id={`${prefix}-ceramic-top`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#aebcbd"/><stop offset=".36" stopColor="#78898b"/><stop offset="1" stopColor="#435154"/></linearGradient>
<linearGradient id={`${prefix}-crystal-left`} x1="0" y1="0" x2=".86" y2="1"><stop stopColor="#e9f5f2"/><stop offset=".22" stopColor="#9cbbb9"/><stop offset=".56" stopColor="#547d7c"/><stop offset="1" stopColor="#a4c0bd"/></linearGradient>
<linearGradient id={`${prefix}-crystal-front`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#dceeed"/><stop offset=".34" stopColor="#8dbab6"/><stop offset=".66" stopColor="#3d7875"/><stop offset="1" stopColor="#204d4d"/></linearGradient>
<linearGradient id={`${prefix}-crystal-right`} x1="0" y1="0" x2="1" y2=".8"><stop stopColor="#bcdad5"/><stop offset=".3" stopColor="#6f9695"/><stop offset=".7" stopColor="#244849"/><stop offset="1" stopColor="#9fbdbb"/></linearGradient>
<linearGradient id={`${prefix}-crystal-top`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f0fbf9"/><stop offset=".38" stopColor="#b2ceca"/><stop offset="1" stopColor="#4f7b79"/></linearGradient>
<linearGradient id={`${prefix}-bevel-light`} x1="0" y1="0" x2=".8" y2="1"><stop stopColor="#ffffff" stopOpacity=".94"/><stop offset=".6" stopColor="#e9f5f2" stopOpacity=".2"/><stop offset="1" stopColor="#a6cfca" stopOpacity=".66"/></linearGradient>
<linearGradient id={`${prefix}-brand-face`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="var(--koa-brand-primary)"/><stop offset="1" stopColor="var(--koa-brand-pressed)"/></linearGradient>
<filter id={`${prefix}-ground-shadow`} x="-50%" y="-100%" width="200%" height="300%"><feGaussianBlur stdDeviation="15"/></filter>
</defs><ellipse cx="314" cy="310" rx="186" ry="23" fill="#000" opacity=".49" filter={`url(#${prefix}-ground-shadow)`}/>
<g><path d="M113 278 308 224 510 274 510 291 318 337 113 292Z" fill={`url(#${prefix}-base-metal)`}/><path d="M113 278 308 222 510 274 318 320Z" fill={`url(#${prefix}-ceramic-top)`}/><path d="M119 277 308 224 503 274 318 317Z" fill="#829394" opacity=".35"/><path d="M113 278 318 320 510 274 318 323Z" fill="#cfdddd" opacity=".47"/>
<path d="M224 245 309 219 398 242 398 249 309 273 224 251Z" fill="#334044"/><path d="M224 245 309 221 398 242 309 266Z" fill="#95a7a8"/>
{/* Solid optical faces, not graph edges. */}
<path d="M310 38 389 96 382 215 310 254 310 105Z" fill={`url(#${prefix}-crystal-right)`}/><path d="M310 38 232 96 238 215 310 254 310 105Z" fill={`url(#${prefix}-crystal-left)`}/>
<path d="M310 38 232 96 310 122 389 96Z" fill={`url(#${prefix}-crystal-top)`}/>
<path d="M232 96 310 122 310 254 238 215Z" fill={`url(#${prefix}-crystal-front)`}/><path d="M310 122 389 96 382 215 310 254Z" fill={`url(#${prefix}-crystal-right)`}/>
<path d="M247 99 310 51 310 112Z" fill="#f9ffff" opacity=".42"/><path d="M310 51 374 98 310 112Z" fill="#dceeed" opacity=".2"/>
<path d="M232 96 310 122 310 254 306 243 306 125 239 102 245 211 238 215Z" fill={`url(#${prefix}-bevel-light)`}/>
<path d="M310 122 389 96 382 215 376 211 382 103 316 126 316 246 310 254Z" fill="#b2d4d0" opacity=".42"/>
<path d="M310 38 389 96 385 98 310 44 236 98 232 96Z" fill={`url(#${prefix}-bevel-light)`}/>
<path d="M253 112 278 120 280 227 257 214Z" fill="#edf9f6" opacity=".17"/><path d="M322 131 368 114 365 209 322 232Z" fill="#a6d0cc" opacity=".12"/>
<path d="M270 153 310 167 310 212 273 192Z" fill={`url(#${prefix}-brand-face)`} opacity=".91"/><path d="M310 167 350 152 347 193 310 212Z" fill="var(--koa-brand-pressed)" opacity=".9"/><path d="M270 153 310 139 350 152 310 167Z" fill="#8bbfba" opacity=".85"/>
</g></svg>);
}
