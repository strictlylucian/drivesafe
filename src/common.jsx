import React from "react"
import {Terms} from "./Glossary"
import {ArrowLeft, ArrowUpRight, ChevronRight} from "lucide-react"

export const gov = "https://www.gov.uk/"
export function External({path,children}) {
  return <a className="external" target="_blank" rel="noreferrer" href={path.startsWith("https:")?path:gov+path}>{children}<ArrowUpRight size={17}/></a>
}
export function Page({title, intro, children, back="", label="Overview", art}) {
  return <div className="page">
    <a className="back" href={"#"+back}><ArrowLeft size={16}/>{label}</a>
    <div className="headline"><div><h1>{title}</h1>{intro && <p><Terms>{intro}</Terms></p>}</div>
    {art!==undefined && <Art id={art}/>}</div>
    {children}
  </div>
}
export function Art({id}) {
  return <div aria-hidden="true" className="art" style={{backgroundPosition:id*50+"% center"}}/>
}
export function Row({icon:Icon,title,sub,href,action,extra}) {
  const Tag=href?"a":"button"
  return <Tag className="row" href={href} onClick={action}>
    {Icon && <Icon/>}<span><strong>{title}</strong>{sub && <small>{sub}</small>}</span>
    {extra}<ChevronRight size={19}/>
  </Tag>
}
export function Bar({value,max}) {
  return <div className="bar"><div style={{width:value/max*100+'%'}}/></div>
}
export function shuffle(items) {
  const out=items.slice()
  for(let i=out.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[out[i],out[j]]=[out[j],out[i]]
  }
  return out
}
