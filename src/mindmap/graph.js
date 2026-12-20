export const root='root'
export const tones=['Sky','Mint','Apricot','Lilac','Rose','Ink']
export const symbols=['Circle','Car','Book','Signpost','Eye','Calendar','Flag','Star','Lightbulb','Target']
export const linkTo=id=>id===root?'#map':'#map/'+id
export const blank=()=>({version:1,items:[],links:[]})

export function starter(compact=false){
  const dx=compact?116:320,dy=compact?165:116
  const items=[
    ['test','My driving test',0,0,'Ink','Car'],
    ['theory','Theory test',-dx,-dy,'Sky','Book'],
    ['practical','Practical test',dx,-dy,'Mint','Signpost'],
    ['hazards','Hazard perception',-dx,dy,'Apricot','Eye'],
    ['day','Test day',dx,dy,'Lilac','Calendar']
  ].map(([id,label,x,y,tone,symbol])=>({kind:'bubble',parent:root,id,label,position:{x,y},tone,symbol}))
  const links=items.slice(1).map(({id})=>({id:'to-'+id,source:'test',target:id,board:root,label:''}))
  return {version:1,items,links}
}

export function pageOf(graph,board){
  const byId=new Map(graph.items.map(item=>[item.id,item]))
  const anchor=byId.get(board)
  const children=graph.items.filter(item=>item.parent===board).map(item=>{
    if(item.kind!=='reference')return item
    // The placement owns its position and wires. Its appearance comes from the original.
    const {label,tone,symbol}=byId.get(item.bubbleId)
    return {...item,label,tone,symbol}
  })
  // The anchor points to the original object, but its outer position stays on its parent canvas.
  return {anchor,nodes:anchor?[{...anchor,position:{x:0,y:0}},...children]:children,
    links:graph.links.filter(link=>link.board===board)}
}

export function trail(graph,board){
  const byId=new Map(graph.items.map(item=>[item.id,item]))
  const path=[]
  for(let item=byId.get(board);item;item=byId.get(item.parent))path.push(item)
  return [{id:root,label:'Mind map'},...path.reverse()]
}

export function availableBubbles(graph,board){
  const present=new Set([board])
  for(const item of graph.items){
    if(item.parent===board)present.add(item.bubbleId??item.id)
  }
  return graph.items.filter(item=>item.kind==='bubble'&&!present.has(item.id))
}

export function addReference(graph,board,bubbleId,position,source){
  if(board!==root&&!graph.items.some(i=>i.kind==='bubble'&&i.id===board))throw Error('Unknown canvas.')
  if(!availableBubbles(graph,board).some(item=>item.id===bubbleId))throw Error('Bubble unavailable on this canvas.')
  const item={id:crypto.randomUUID(),kind:'reference',parent:board,bubbleId,position}
  const next={...graph,items:graph.items.concat(item)}
  const from=source??(board===root?null:board)
  return from?connect(next,board,from,item.id):next
}

export function branch(graph,id){
  const children=new Map()
  for(const item of graph.items){
    if(!children.has(item.parent))children.set(item.parent,[])
    children.get(item.parent).push(item.id)
  }
  const ids=new Set([id])
  for(const current of ids)for(const child of children.get(current)??[])ids.add(child)
  return ids
}

export function removeItem(graph,id){
  const ids=branch(graph,id)
  for(const item of graph.items){
    if(item.kind==='reference'&&ids.has(item.bubbleId))ids.add(item.id)
  }
  return {...graph,items:graph.items.filter(item=>!ids.has(item.id)),
    links:graph.links.filter(l=>!ids.has(l.source)&&!ids.has(l.target)&&!ids.has(l.board))}
}

export function connect(graph,board,source,target){
  const ids=new Set(pageOf(graph,board).nodes.map(n=>n.id))
  if(!ids.has(source)||!ids.has(target))throw Error('Choose two items on this canvas.')
  const link={id:crypto.randomUUID(),board,source,target,label:''}
  return {...graph,links:[...graph.links,link]}
}

// Search nearby grid cells first so new items do not pile up at the viewport centre.
export function positionFor(nodes,centre,compact=false){
  const free=(x,y)=>nodes.every(n=>Math.abs(n.position.x-x)>=260||Math.abs(n.position.y-y)>=190)
  if(free(centre.x,centre.y))return centre
  if(compact){
    for(const sign of [-1,1]){
      const y=centre.y+sign*208
      if(free(centre.x,y))return {x:centre.x,y}
    }
  }
  for(let r=1;;r++){
    for(let i=-r;i<=r;i++){
      for(const [a,b] of [[r,i],[-r,i],[i,r],[i,-r]]){
        const x=Math.round(centre.x)+a*296,y=Math.round(centre.y)+b*200
        if(free(x,y))return {x,y}
      }
    }
  }
}

export function lanes(links){
  const groups=new Map()
  for(const link of links){
    const key=[link.source,link.target].sort().join(':')
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(link)
  }
  const offsets=new Map()
  // IndexedDB can return edges in a different order after reload.
  for(const group of groups.values())group.sort((a,b)=>a.id.localeCompare(b.id)).forEach(({id,source,target},i)=>{
    offsets.set(id,source===target?i:(i-(group.length-1)/2)*(source<target?1:-1))
  })
  return offsets
}
