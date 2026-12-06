import { useEffect, useState } from "react";
import { Play as PlayIcon } from "lucide-react";

type VideoAfiliadoApi = { bind: (evento: string, callback: () => void) => void; unbind?: (evento: string, callback: () => void) => void; play: () => void };

declare global {
  interface Window {
    _wq: { id: string; options: { autoPlay: boolean; playerColor: string }; onReady: (video: VideoAfiliadoApi) => void }[];
  }
}

export function VideoAfiliados() {
  const [showButton, setShowButton] = useState(false);
  const [videoReady, setVideoReady] = useState(false);

  // Substitua pelo ID do seu vídeo de afiliados
  const wistiaId = "c7gl82cath"; 

  useEffect(() => {
    document.documentElement.style.backgroundColor = "black";
    document.body.style.backgroundColor = "black";
    document.body.style.overflowY = "auto"; 

    let player: VideoAfiliadoApi | undefined;
    let closed = false;
    const start = () => {
      if (!closed) document.dispatchEvent(new CustomEvent('ct-wistia', { detail: { stage: 'start', id: wistiaId } }));
    };
    const complete = () => {
      if (closed) return;
      setShowButton(true);
      document.dispatchEvent(new CustomEvent('ct-wistia', { detail: { stage: 'complete', id: wistiaId } }));
    };

    window._wq = window._wq || [];
    window._wq.push({
      id: wistiaId,
      options: {
        autoPlay: true,
        playerColor: "2566af",
      },
      onReady: (video: VideoAfiliadoApi) => {
        if (closed) return;
        player = video;
        setVideoReady(true);
        video.bind("play", start);
        video.bind("end", complete);
        video.play();
      },
    });

    const script1 = document.createElement("script");
    script1.src = `https://fast.wistia.com/embed/medias/${wistiaId}.jsonp`;
    script1.async = true;
    document.body.appendChild(script1);

    const script2 = document.createElement("script");
    script2.src = "https://fast.wistia.com/assets/external/E-v1.js";
    script2.async = true;
    document.body.appendChild(script2);

    return () => {
      closed = true;
      player?.unbind?.('play', start);
      player?.unbind?.('end', complete);
      document.documentElement.style.backgroundColor = "";
      document.body.style.backgroundColor = "";
      if (document.body.contains(script1)) document.body.removeChild(script1);
      if (document.body.contains(script2)) document.body.removeChild(script2);
    };
  }, [wistiaId]);

  const goToAffiliate = () => {
    const searchParams = window.location.search;
    window.location.href = "/seja-afiliado" + searchParams;
  };

  return (
    <div className="min-h-screen w-full bg-black flex flex-col items-center pt-8 pb-20 relative">
      <div className="w-[95%] max-w-lg md:max-w-xl lg:max-w-2xl relative shadow-2xl">
        <div 
          className="wistia_responsive_wrapper" 
          style={{ 
            height: "auto", 
            width: "100%", 
            aspectRatio: "9/16",
            position: "relative",
            backgroundColor: "black" 
          }}
        >
          <div 
            className={`wistia_embed wistia_async_${wistiaId} seo=true videoFoam=true`} 
            style={{ height: "100%", width: "100%", position: "relative" }}
          >
          </div>
        </div>

        {showButton && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 z-50">
            <button
              data-cta="video_afiliados_overlay_cadastro" onClick={goToAffiliate}
              className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-full text-xl md:text-2xl font-bold flex items-center gap-3 shadow-2xl animate-bounce"
            >
              <PlayIcon fill="white" /> QUERO SER AFILIADO
            </button>
          </div>
        )}

        {!videoReady && (
          <div className="absolute inset-0 bg-black flex items-center justify-center z-40">
            <div className="text-white text-xl animate-pulse">Carregando...</div>
          </div>
        )}
      </div>
    </div>
  );
}