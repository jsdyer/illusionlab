// Metres throughout, except width (centimetres), zoom (millimetres) and goal (ratio).
export const scenes = [
  {id:'coast', label:'Lighthouse', title:'A lighthouse in your hand', art:'coast',
    width:18, near:0.75, height:18, far:75, eye:1.4, base:0, zoom:40, goal:1,
    cue:'Turn your palm up, fingers together. Line up the base of the tower with the top of your palm.'},
  {id:'mug', label:'Hiker in a mug', title:'Hiker in a mug', art:'hiker',
    width:9, near:0.6, height:1.8, far:8, eye:1.4, base:0, zoom:30, goal:1.5,
    cue:'Ask a friend to stand still in a clear, level space. Bring the mug rim up until it just covers their shoes.'},
  {id:'tree', label:'Book forest', title:'A tree on a book', art:'tree',
    width:24, near:1.2, height:9, far:30, eye:1.5, base:0, zoom:35, goal:1.5,
    cue:'Hold a closed book level, spine towards the lens. Line up the tree trunk with the middle of its top edge.'},
  {id:'custom', label:'Your own', title:'Your own composition', art:'custom',
    width:15, near:1, height:3, far:20, eye:1.4, base:0, zoom:55, goal:1,
    cue:'Use the horizontal span of any prop and the vertical height of a distant subject. Line up their centres, then align the two edges.'}
];
