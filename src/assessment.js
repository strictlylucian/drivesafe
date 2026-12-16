export const multipleChoiceMark=43
export const hazardMark=44
export function passesHazards(score,choiceScore){
  return score>=hazardMark&&(choiceScore===undefined||choiceScore>=multipleChoiceMark)
}
