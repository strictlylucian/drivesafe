import {root} from './graph.js'

export const original='main'
export const mapLink=(id,board=root)=>'#map/'+id+(board===root?'':'/'+board)

export function mapRoute(path){
  if(!path)return null
  const [id,board=root]=path.split('/')
  return {id,board}
}

export function validateName(maps,name,except){
  const text=name.trim()
  if(!text||text.length>80)throw Error('Enter a map name between 1 and 80 characters.')
  if(maps.some(map=>map.id!==except&&map.name.toLowerCase()===text.toLowerCase())){
    throw Error('You already have a map with that name.')
  }
  return text
}

export function uniqueName(maps,name){
  const names=new Set(maps.map(map=>map.name.toLowerCase()))
  let candidate=name.slice(0,80).trim()
  for(let n=2;names.has(candidate.toLowerCase());n++){
    const suffix=' ('+n+')'
    candidate=name.slice(0,80-suffix.length).trim()+suffix
  }
  return candidate
}
