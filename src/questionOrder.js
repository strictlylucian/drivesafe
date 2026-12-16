// Exponential race sampling gives a weighted shuffle without replacement.
// A skipped timed question has a recorded miss but no chosen option.
export function questionOrder(questions,{answers,lastChoices},random=Math.random){
  return questions.map(question=>{
    const {id}=question
    const unanswered=!Object.hasOwn(answers,id)||lastChoices[id]===null
    const weight=unanswered?1.5:1
    return {question,rank:-Math.log1p(-random())/weight}
  }).sort((a,b)=>a.rank-b.rank).map(entry=>entry.question)
}
