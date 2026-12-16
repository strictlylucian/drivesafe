// Records created before choice history existed only contain the correctness flag.
export function loadProgress(json){
  if(json===null)return {answers:{},lastChoices:{},clips:{},checks:[],saved:[],runs:[]}
  const data=JSON.parse(json)
  if(!Object.hasOwn(data,'lastChoices'))data.lastChoices={}
  return data
}
export function markAnswers(data,questions,choices){
  const answers={...data.answers}
  const lastChoices={...data.lastChoices}
  for(const q of questions){
    const choice=Object.hasOwn(choices,q.id)?choices[q.id]:null
    answers[q.id]=choice===q.choices[0]
    if(answers[q.id])delete lastChoices[q.id]
    else lastChoices[q.id]=choice
  }
  return {answers,lastChoices}
}
