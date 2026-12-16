import React from 'react'
import {Terms} from './Glossary'
import {tell,show,tests,skills} from './data/practical'
import {Page,External,Bar} from './common'
export const checks=[
  'Bring your UK photocard licence with a recognisable photo. With a paper-only licence bring a valid passport too. With an NI licence take both parts.',
  'Confirm your theory pass is still valid. Bring the certificate if you took theory in Northern Ireland. GB passes are checked electronically.',
  'Confirm the centre, time and meeting point in your booking email. Arrange your instructor’s car or verify your own against the rules below.',
  'Pack any glasses or contact lenses you need to read a modern number plate at 20 metres.',
  'Check the car is roadworthy, taxed, insured for a driving test and has a current MOT if required.',
  'Check tyres, fuel or charge, lights and mirrors. Fit front and rear L plates (D plates also allowed in Wales) and the examiner’s extra interior mirror.',
  'Clear the footwells, dashboard and seats. Make sure the cabin is smoke-free and any recording equipment follows DVSA rules.',
  'Rehearse the bonnet checks and locate the controls in the car you will use.'
]
function Accordion({items}){
  return items.map(([title,body])=><details key={title}><summary><Terms>{title}</Terms></summary><p><Terms>{body}</Terms></p></details>)
}
function Booking(){
  return <>
    <h2>Before you book</h2>
    <p><Terms>Get your provisional licence from DVLA before lessons. Most learners can start at 17. Check eyesight, supervision, insurance and residency requirements. Tell DVSA about any adjustments you need when booking.</Terms></p>
    <div className="resources"><External path="apply-first-provisional-driving-licence">Apply for a provisional licence</External><External path="driving-lessons-learning-to-drive">Rules for learning and supervision</External></div>
    <h2>Theory · £23</h2><p><Terms>Have your licence details, email and payment card ready. Take your photocard, or a valid passport with a paper licence. NI licence holders need both parts. Bring proof of a name change since booking. Personal belongings go in a locker. Pass both sections together. After a failed attempt, wait at least 3 working days to sit again.</Terms></p>
    <div className="resources"><External path="book-theory-test">Book theory</External><External path="change-theory-test">Change</External><External path="cancel-theory-test">Cancel</External><External path="theory-test/what-to-take">ID requirements</External></div>
    <h2>Practical · £62 weekdays, £75 premium slots</h2>
    <p><Terms>Pass within two years of theory. Have your driving licence number, payment card and instructor reference if checking availability. Book and manage your own car test through DVSA. Unofficial search services are prohibited. You can change twice. Centre moves are restricted to nearby centres or the permitted original centre under the current rules.</Terms></p>
    <p>To avoid paying again, allow at least 10 full working days for practical changes or cancellations and 3 for theory. Saturdays count. Sundays and public holidays do not.</p>
    <div className="resources"><External path="book-driving-test">Book practical</External><External path="check-driving-test">Check appointment</External><External path="change-driving-test">Change</External><External path="cancel-driving-test">Cancel</External><External path="guidance/changes-to-driving-test-booking-rules-in-2026">Booking restrictions</External><External path="driving-test-cost">Current fees</External></div>
  </>
}
export function Practical({mode='day',data,toggle}){
  const tabs={day:'Test day',checks:'Checklist',safety:'Show me, tell me',skills:'Manoeuvres',book:'Booking'}
  return <Page title="Practical test" intro="Prepare for your GB car driving test, from booking to the examiner’s feedback." art={2}>
    <div className="tabs">{Object.entries(tabs).map(([key,name])=><a key={key} href={'#practical/'+key} aria-current={mode===key?'page':undefined}>{name}</a>)}</div>
    <article>
    {mode==='book'&&<Booking/>}
    {mode==='day'&&<>
      <h2>What happens on the day</h2>
      <p>Meet the examiner with your licence and a suitable car. You can have your instructor or another eligible observer with you. Expect about 35 minutes of driving, or 65 for an extended test. The same assessment applies to manual and automatic cars.</p>
      <a className="btn" href="#practical/checks">Open test day checklist</a>
      <Accordion items={tests}/>
      <h2>Extra support</h2>
      <p><Terms>Tell DVSA when you book about a health condition, disability or learning difficulty. You can discuss vehicle adaptations with the examiner. Depending on your needs, the examiner can use written notes, hand signals or adjusted independent driving directions. The driving standard stays the same.</Terms></p>
      <div className="resources"><External path="driving-test/disability-health-condition-or-learning-difficulty">Practical adjustments</External><External path="theory-test/reading-difficulty-disability-or-health-condition">Theory test support</External></div>
      <div className="resources"><External path="driving-test/what-happens-during-test">Test format</External><External path="driving-test/driving-test-faults-result">Marking and results</External><External path="driving-test/if-your-test-is-cancelled">Cancellations</External></div>
    </>}
    {mode==='checks'&&<>
      <h2>What to bring and check</h2><p>{data.checks.length} of {checks.length} ready</p><Bar value={data.checks.length} max={checks.length}/>
      {checks.map((s,i)=><label key={i} className="check"><input type="checkbox" checked={data.checks.includes(i)} onChange={()=>toggle('checks',i)}/><span><Terms>{s}</Terms></span></label>)}
      <h2>Using your own car</h2>
      <p><Terms>Check the DVSA model exclusions and safety recalls before committing. Some cars have restricted visibility. Bring evidence for any recall work DVSA requires. Hire cars need dual controls.</Terms></p>
      <p><Terms>Four wheels, maximum authorised mass up to 3,500 kg, capable of 62 mph, factory-fitted mph speedometer, proper passenger head restraint and belt. No safety warning lights, damaged tyres or space saver fitted. Meet legal tread depth and window tint limits. Keep a convertible roof up.</Terms></p>
      <p>Outward-facing insurance cameras must not record cabin images or sound. Parking sensors, cameras and hill assist are allowed. Do your own observations and driving. Do not use self-parking or autopilot.</p>
      <div className="resources"><External path="driving-test/what-to-take">Documents and replacements</External><External path="driving-test/using-your-own-car">Full vehicle rules and excluded cars</External></div>
    </>}
    {mode==='safety'&&<><h2>Tell me · before driving</h2><p>Try answering aloud before opening each explanation. You’ll get one of these 14 checks.</p><Accordion items={tell}/>
      <h2>Show me · while driving</h2><p>You’ll be asked for one of these seven tasks. Wait for a safe moment and keep control. Learn the switches while parked first.</p>
      <Accordion items={show}/><div className="resources"><External path="government/publications/car-show-me-tell-me-vehicle-safety-questions/car-show-me-tell-me-vehicle-safety-questions">DVSA demonstrations and exact prompts</External></div></>}
    {mode==='skills'&&<><h2>Skills to practise with your instructor</h2><p>Practise in both quiet and busy conditions. Use your mirrors and check blind spots throughout each manoeuvre.</p><Accordion items={skills}/><div className="resources"><External path="government/publications/record-your-private-practice-when-youre-learning-to-drive">Record private practice</External></div></>}
    </article>
  </Page>
}
