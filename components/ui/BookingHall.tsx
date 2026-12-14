'use client';

import { Component, useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { ACESFilmicToneMapping, type PerspectiveCamera } from 'three';
import { bootHall } from './sarathiHall';

type Props = {
  host: RefObject<HTMLDivElement | null>;
  focused: string | null;
  picked: string[];
  ready: () => void;
  fail: (reason:string) => void;
};

class SceneBoundary extends Component<{children:ReactNode; fail:(reason:string)=>void},{failed:boolean}> {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  componentDidCatch(error:Error){this.props.fail(error.message); }
  render(){return this.state.failed?null:this.props.children;}
}
function Auditorium({host,focused,picked,ready,fail}:Props){
  const {gl,scene,camera,invalidate}=useThree();
  const hall=useRef<ReturnType<typeof bootHall>|null>(null);
  const selection=useRef({focused,picked});
  useEffect(()=>{
    selection.current={focused,picked};
    if(focused)hall.current?.seat(focused);
    else hall.current?.bookingOverview();
    hall.current?.markBookingSeats(picked,focused);
  },[focused,picked]);
  useEffect(()=>{
    if(!host.current){fail('Missing preview host');return;}
    host.current.dataset.previewStage='room-loading';
    gl.toneMapping=ACESFilmicToneMapping;
    gl.toneMappingExposure=1.17;
    const api=bootHall(host.current,{
      ready:()=>{
        const {focused,picked}=selection.current;
        if(focused)api.seat(focused);
        else api.bookingOverview();
        api.markBookingSeats(picked,focused);
        if(host.current)host.current.dataset.previewStage='ready';
        ready();
      },
      error:()=>fail(host.current?.dataset.loadError??'Original hall could not render'),time:()=>{},status:()=>{},select:()=>{},
    },'booking',{renderer:gl,scene,camera:camera as PerspectiveCamera,invalidate});
    hall.current=api;
    return ()=>{hall.current=null;api.dispose();};
  },[host,gl,scene,camera,invalidate,ready,fail]);
  return null;
}
export default function BookingHall(props:Props){
  return <SceneBoundary fail={props.fail}>
    <Canvas
      aria-hidden="true"
      style={{position:'absolute',inset:0,width:'100%',height:'100%'}}
      camera={{fov:47,near:.07,far:110}}
      gl={{antialias:true,alpha:false,powerPreference:'low-power'}}
      dpr={[1,typeof window!=='undefined'&&window.innerWidth<820?1.12:1.45]}
      frameloop="demand"
      onCreated={()=>{if(props.host.current)props.host.current.dataset.previewStage='canvas-created';}}
      fallback="Live 3D preview is not supported in this browser."
    >
      <Auditorium {...props}/>
    </Canvas>
  </SceneBoundary>;
}
