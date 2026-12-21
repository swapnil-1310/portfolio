import { Float32BufferAttribute, InstancedBufferGeometry } from 'three'

// Parameterize the disc, tail and two cephalic fins separately so that the
// vertex shader can bend each along its own length in a single draw call.
export function mantaGeometry(compact:boolean){
  const vertices:number[] = []
  const indices:number[] = []
  function patch(part:number, columns:number, rows:number){
    const offset = vertices.length/3
    for(let row=0;row<=rows;row++){
      for(let column=0;column<=columns;column++){
        vertices.push(2*column/columns-1, row/rows, part)
        if(row===rows || column===columns) continue
        const a = offset+row*(columns+1)+column
        const b = a+columns+1
        indices.push(a,b,a+1,b,b+1,a+1)
      }
    }
  }
  patch(0,compact?64:160,compact?24:44)
  patch(1,2,compact?30:58)
  patch(2,compact?8:12,compact?12:20)
  patch(3,compact?8:12,compact?12:20)
  const geometry = new InstancedBufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(vertices,3))
  geometry.setIndex(indices)
  geometry.instanceCount = 3
  return geometry
}
