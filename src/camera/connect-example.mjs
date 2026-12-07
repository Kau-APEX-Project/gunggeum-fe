import {createCameraRecognizer, MODEL_SHA256} from './camera.mjs';

export function createCameraController(camera,{onCandidates=()=>{},onOpenBuilding=()=>{},onError=()=>{}}={}) {
  let latest=null,sequence=0,closed=false;
  const showError=e=>{if(!['SUPERSEDED','DISPOSED'].includes(e.code))onError(e.code||'ERROR',e.message);};
  return {
    async enter(){try{await camera.prepare();}catch(e){if(!closed)showError(e);}},
    async selectPhoto(file){
      if(closed)return;
      const call=++sequence;latest=null;onCandidates([]);
      try{
        const result=await camera.recognize(file);
        if(closed||call!==sequence)return;
        latest=result;onCandidates(result.candidates);
      }catch(e){if(!closed&&call===sequence)showError(e);}
    },
    choose(candidate){
      if(closed||!latest?.candidates.includes(candidate))return;
      if(candidate.mapping_status!=='confirmed'||!candidate.card_id||!candidate.poi_id||!Number.isInteger(candidate.building_serial)){
        onError('UNMAPPED_CARD','전각 연결 정보를 확인하세요.');return;
      }
      onOpenBuilding({cardId:candidate.card_id,poiId:candidate.poi_id,serial:candidate.building_serial});
    },
    leave(){sequence++;latest=null;camera.cancelPending();onCandidates([]);},
    async destroy(){closed=true;sequence++;latest=null;await camera.dispose();}
  };
}

export async function createCameraFeature({onState,onCandidates,onOpenBuilding,onError}) {
  const base=new URL(`${import.meta.env.BASE_URL}camera/`,window.location.origin);
  const ort=await import(/* @vite-ignore */new URL('ort/ort.webgpu.min.mjs',base).href);
  const camera=createCameraRecognizer({ort,
    modelUrl:new URL('exp_field_002_weightint8/model.onnx',base).href,
    mappingUrl:new URL('exp_field_002_weightint8/class_mapping.json',base).href,
    wasmPaths:new URL('ort/',base).href,expectedHash:MODEL_SHA256,
    modelVersion:'exp_field_002_weightint8',onState});
  return createCameraController(camera,{onCandidates,onOpenBuilding,onError});
}
