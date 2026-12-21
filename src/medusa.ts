import { Float32BufferAttribute, InstancedBufferGeometry } from 'three'

// All animals share a single draw call. The shader supplies the curved surface,
// so these patches only need local coordinates, a part number and a strand ID.
export function medusaGeometry(compact: boolean) {
  const geometry = new InstancedBufferGeometry()
  const vertices:number[] = [], indices:number[] = []
  function strip(kind:number, across:number, along:number, copies=1) {
    for(let i=0;i<copies;i++){
      const first=vertices.length/3
      for(let y=0;y<=along;y++) {
        for(let x=0;x<=across;x++){
          vertices.push(x/across,y/along,kind+i/copies)
          if(x===across || y===along) continue
          const a=first+y*(across+1)+x, b=a+across+1
          indices.push(a,b,a+1,a+1,b,b+1)
        }
      }
    }
  }
  strip(0,compact?64:160,compact?18:52) // mantle
  strip(1,compact?4:8,compact?36:100,6) // folded oral arms
  strip(2,1,compact?24:84,compact?24:56) // trailing filaments
  strip(3,compact?14:40,compact?8:14,4) // luminous lobes
  geometry.setAttribute('position',new Float32BufferAttribute(vertices,3))
  geometry.setIndex(indices)
  geometry.instanceCount=compact?4:5
  return geometry
}
