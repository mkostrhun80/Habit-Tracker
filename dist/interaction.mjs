// Keep the value before the first activation: two native checkbox clicks must
// become one skip gesture, including when the original checkbox was mixed.
export function createCellInteraction({read,write,now=()=>performance.now()}){
  let previous=null;
  return {
    reset(){previous=null;},
    activate(id,date,{pointer=true,detail=1}={}){
      const value=read(id,date),time=now();
      const double=pointer&&previous?.id===id&&previous.date===date&&(detail===2||time-previous.at<=450);
      const status=double?(previous.value==='skip'?null:'skip'):(value===true?null:true);
      previous=double||!pointer?null:{id,date,at:time,value};
      if(!write(id,date,status)){previous=null;return false;}
      return true;
    }
  };
}
