import React,{Suspense,lazy,useEffect,useState} from "react"
import {createRoot} from "react-dom/client"
import {ChartNoAxesColumn, Menu, X, CarFront, ChevronDown, Check} from "lucide-react"
import "@fontsource-variable/dm-sans/index.css"
import "./style.css"
import "./study.css"
import {useProgress} from "./progress"
import {External} from "./common"
import {Home,History,Saved} from "./Overview"
import Signs from "./Signs"
import Mistakes from "./Mistakes"
import {Glossary,Terms} from "./Glossary"
import "./learning.css"
import {Theory,Quiz} from "./Theory"
import {Practical} from "./Practical"
import Library from "./Library"
const Hazard=lazy(()=>import('./Hazard'))
const MindMap=lazy(()=>import('./mindmap/MindMap'))
const pages={"":"Overview",theory:"Theory test",hazard:"Hazard perception",practical:"Practical test",map:"Mind maps",progress:"My progress"}
function App(){
  const [route,navigate]=useState(location.hash.slice(1))
  const [menu,open]=useState(false)
  const [region,show]=useState(false)
  const progress=useProgress()
  useEffect(()=>{
    function change(){navigate(location.hash.slice(1));open(false);show(false);window.scrollTo(0,0)}
    function close(e){
      if(e.type==='keydown'){
        if(e.key==='Escape'){show(false);open(false)}
        return
      }
      // React may already have replaced the menu icon by the time the
      // click reaches window. Use the original path for outside clicks.
      const path=e.composedPath()
      if(!path.some(node=>node.matches?.('.region')))show(false)
      if(!path.some(node=>node.matches?.('header')))open(false)
    }
    window.addEventListener('hashchange',change)
    window.addEventListener('click',close)
    window.addEventListener('keydown',close)
    return ()=>{window.removeEventListener('hashchange',change);window.removeEventListener('click',close);window.removeEventListener('keydown',close)}
  },[])
  const [page,section]=route.split('/')
  const mode=page==='map'?route.slice(4):section
  const Page=({mistakes:Mistakes,library:Library,theory:Theory,quiz:Quiz,hazard:Hazard,practical:Practical,map:MindMap,progress:History,saved:Saved,signs:Signs})[page]||Home
  const active=['quiz','signs','saved','library','mistakes'].includes(page)?'theory':page
  const session=page==='map'||page==='quiz'||page==='hazard'&&mode
  const key=page==='map'?page:route
  return <Glossary key={key}>
    <header><div className="wrap top">
      <a href="#" className="brand"><img width="38" src="./road.svg" alt=""/>DriveSafe</a>
      <nav className={menu?"open":""}>{Object.entries(pages).map(([key,label])=>
        <a key={key} href={'#'+key} aria-current={key===active?'page':undefined} onClick={()=>open(false)}>{key==='progress'&&<ChartNoAxesColumn size={19}/>}{label}</a>)}</nav>
      <div className="region"><button aria-expanded={region} onClick={()=>{show(!region);open(false)}}><CarFront size={19}/>Car <ChevronDown size={16}/></button>
      {region&&<div className="popover"><strong><Check size={17}/> Car · Great Britain</strong><p>Category B practice for England, Scotland and Wales.</p>
      <External path="learn-to-drive-a-car">Car licence guide</External>
      <External path="https://www.nidirect.gov.uk/articles/guide-booking-your-practical-driving-test">Northern Ireland tests</External>
      <External path="browse/driving/learning-to-drive">Other vehicle tests</External></div>}</div>
      <button className="mobile" aria-label="Toggle menu" aria-expanded={menu} onClick={()=>{open(!menu);show(false)}}>{menu?<X/>:<Menu/>}</button>
    </div></header>
    <main className={page==='map'?'mapPage':'wrap'}><Suspense fallback={<p>Loading…</p>}><Page key={key} mode={mode} {...progress}/></Suspense></main>
    {!session&&<footer className="wrap"><Terms>Independent GB car practice. DriveSafe is unaffiliated with DVSA and DVLA.</Terms> Original questions and simulations. Traffic signs © Crown copyright. Contains public sector information licensed under the <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/">Open Government Licence v3.0</a>. Guidance checked 16 December 2026.</footer>}
  </Glossary>
}
createRoot(document.getElementById("root")).render(<App/>)
