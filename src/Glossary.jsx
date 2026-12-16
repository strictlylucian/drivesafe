import React,{createContext,useContext,useRef,useState,useLayoutEffect} from 'react'
import {X} from 'lucide-react'

const terms={
  AED:['Automated external defibrillator','A portable device that checks someone’s heart rhythm and advises whether an electric shock is needed.'],
  CPR:['Cardiopulmonary resuscitation','An emergency procedure using chest compressions, with rescue breaths if trained, when someone is unresponsive and not breathing normally.'],
  ABS:['Anti-lock braking system','Helps prevent the wheels locking during hard braking so you can maintain steering control.'],
  MOT:['Ministry of Transport test','The vehicle safety, roadworthiness and emissions check named after the former Ministry of Transport.'],
  DVLA:['Driver and Vehicle Licensing Agency','Keeps driving licence and vehicle registration records in Great Britain.'],
  DVSA:['Driver and Vehicle Standards Agency','Runs theory and practical driving tests in Great Britain.'],
  SORN:['Statutory Off Road Notification','A declaration to DVLA that a vehicle is being kept off the public road.'],
  V5C:['Vehicle registration certificate','The reference for the vehicle log book. It records the registered keeper and details of the vehicle.'],
  HOV:['High occupancy vehicle','A vehicle carrying at least the number of people specified on the lane sign.'],
  UK:['United Kingdom','England, Scotland, Wales and Northern Ireland.'],
  GB:['Great Britain','England, Scotland and Wales.'],
  NI:['Northern Ireland','Driving tests in Northern Ireland are administered separately by the Driver & Vehicle Agency.'],
  ID:['Identification','A document used to confirm who you are.'],
  mph:['Miles per hour','A speed measured by the number of miles travelled in one hour.'],
  mm:['Millimetres','There are ten millimetres in one centimetre.'],
  cm:['Centimetres','There are one hundred centimetres in one metre.'],
  kg:['Kilograms','A unit of mass. One thousand kilograms make one tonne.'],
  'sat nav':['Satellite navigation','A system that uses satellite signals to work out your location and give directions.']
}
const lookup=Object.fromEntries(Object.keys(terms).map(word=>[word.toLowerCase(),word]))
const pattern=new RegExp('\\b('+Object.keys(terms).join('|')+')\\b','gi')
const OpenTerm=createContext(null)
export function Glossary({children}){
  const dialog=useRef(null)
  const [word,select]=useState(null)
  useLayoutEffect(()=>{
    if(word)dialog.current.showModal()
  },[word])
  return <OpenTerm.Provider value={select}>
    {children}
    <dialog ref={dialog} aria-labelledby="meaning" className="definition" onClose={()=>select(null)}
      onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
      <div>
        <div className="between"><b>{word}</b><button className="circle" aria-label="Close definition" onClick={()=>dialog.current.close()}><X size={19}/></button></div>
        <h2 id="meaning">{word&&terms[word][0]}</h2>
        <p>{word&&terms[word][1]}</p>
      </div>
    </dialog>
  </OpenTerm.Provider>
}

export function Terms({children}){
  const open=useContext(OpenTerm)
  return children.split(pattern).map((text,i)=>{
    if(i%2===0)return text
    const key=lookup[text.toLowerCase()]
    return <button key={i} className="term" type="button" aria-haspopup="dialog" title={'Explain '+text}
      onClick={e=>{e.preventDefault();e.stopPropagation();open(key)}}>{text}</button>
  })
}
