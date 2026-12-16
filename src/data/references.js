import {driverNotes} from './driverNotes.js'
import {roadNotes} from './roadNotes.js'
import {groups} from './signNotes.js'

const code='guidance/the-highway-code/'
const chapters=[
  [35,'rules-for-pedestrians-1-to-35'],
  [46,'rules-for-users-of-powered-wheelchairs-and-mobility-scooters-36-to-46'],
  [58,'rules-about-animals-47-to-58'],
  [82,'rules-for-cyclists-59-to-82'],
  [88,'rules-for-motorcyclists-83-to-88'],
  [102,'rules-for-drivers-and-motorcyclists-89-to-102'],
  [158,'general-rules-techniques-and-advice-for-all-drivers-and-riders-103-to-158'],
  [203,'using-the-road-159-to-203'],
  [225,'road-users-requiring-extra-care-204-to-225'],
  [237,'driving-in-adverse-weather-conditions-226-to-237'],
  [252,'waiting-and-parking-238-to-252'],
  [274,'motorways-253-to-273'],
  [287,'breakdowns-and-incidents-274-to-287'],
  [307,'road-works-level-crossings-and-tramways-288-to-307']
]
const supplements={
  A3:['Annex 3',code+'annex-3-motor-vehicle-documentation-and-learner-driver-requirements'],
  A5:['Annex 5',code+'annex-5-penalties#newdrivers'],
  A6:['Annex 6',code+'annex-6-vehicle-maintenance-safety-and-security'],
  A7:['Annex 7',code+'annex-7-first-aid-on-the-road'],
  lights:['Light signals',code+'light-signals-controlling-traffic'],
  markings:['Road markings',code+'road-markings'],
  ...Object.fromEntries(groups.map(g=>[g.key,[g.name,code+'traffic-signs#'+g.anchor]])),
  hazard:['DVSA hazard guide','theory-test/hazard-perception-test'],
  licence:['DVLA','government/organisations/driver-and-vehicle-licensing-agency'],
  keeper:['Vehicle log book','vehicle-log-book'],
  mot:['MOT guidance','getting-an-mot'],
  theory:['Theory pass validity','theory-test/pass-mark-and-result'],
  address:['Updating your address','change-address-driving-licence'],
  sorn:['Taking a vehicle off the road','make-a-sorn'],
  tax:['Vehicle tax','vehicle-tax'],
  health:['Medical conditions','driving-medical-conditions'],
  automatic:['Manual licence upgrade','automatic-driving-licence-to-manual'],
  towing:['Towing safety','towing-with-car/safety-checks'],
  cpr:['Resuscitation Council UK','https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/adult-basic-life-support-guidelines']
}
export function reference(key){
  if(supplements[key]){
    const [label,path]=supplements[key]
    return {label,path}
  }
  const chapter=/^H[123]$/.test(key)?'introduction':chapters.find(([last])=>Number(key)<=last)[1]
  return {label:'Rule '+key,path:code+chapter+'#rule'+key.toLowerCase()}
}
const notes={...driverNotes,...roadNotes}
export function writtenSupport(topic,index){
  const line=notes[topic].trim().split('\n')[index]
  const boundary=line.indexOf(' ')
  return {referenceCodes:line.slice(0,boundary).split(','),hint:line.slice(boundary+1)}
}
export function distanceSupport(type){
  const hints=[
    'The reaction part of the chart increases by about three metres for each extra 10 mph.',
    'This is only the distance after the pedal is pressed. It grows roughly with the square of speed.',
    'Include the ground covered while reacting and while braking. The second part grows faster with speed.'
  ]
  return {referenceCodes:['126'],hint:hints[type]}
}
