"""ComfyUI local SD 1.5 workflow. Client never supplies server paths."""

import httpx, secrets, time, os
from fastapi import HTTPException, Response

BASE = os.getenv("COMFYUI_BASE_URL", "http://127.0.0.1:8188").rstrip("/")


def workflow(prompt, checkpoint):
    def node(kind, **inputs):
        return dict(class_type=kind, inputs=inputs)

    return {
        "1": node("CheckpointLoaderSimple", ckpt_name=checkpoint),
        "2": node("CLIPTextEncode", clip=["1", 1], text=prompt),
        "3": node(
            "CLIPTextEncode", clip=["1", 1], text="text, watermark, blur, artifacts"
        ),
        "4": node("EmptyLatentImage", width=512, height=640, batch_size=1),
        "5": node(
            "KSampler",
            model=["1", 0],
            positive=["2", 0],
            negative=["3", 0],
            latent_image=["4", 0],
            seed=secrets.randbits(40),
            steps=20,
            cfg=7,
            sampler_name="euler",
            scheduler="normal",
            denoise=1,
        ),
        "6": node("VAEDecode", samples=["5", 0], vae=["1", 2]),
        "7": node("SaveImage", images=["6", 0], filename_prefix="ContentForge"),
    }


def checkpoints():
    try:
        r = httpx.get(
            BASE + "/object_info/CheckpointLoaderSimple", trust_env=False, timeout=5
        )
        r.raise_for_status()
        return r.json()["CheckpointLoaderSimple"]["input"]["required"]["ckpt_name"][0]
    except Exception as exc:
        raise HTTPException(
            503, "ComfyUI erişilemiyor. 8188 portunu ve SD 1.5 modelini kontrol edin."
        ) from exc


def render(prompt, model):
    if model not in checkpoints():
        raise HTTPException(422, "Geçerli bir checkpoint seçin.")
    try:
        with httpx.Client(base_url=BASE, trust_env=False, timeout=20) as c:
            r = c.post("/prompt", json={"prompt": workflow(prompt, model)})
            r.raise_for_status()
            job = r.json()["prompt_id"]
            for _ in range(240):
                time.sleep(2)
                rec = c.get("/history/" + job).json().get(job)
                if not rec:
                    continue
                image = rec["outputs"]["7"]["images"][0]
                out = c.get("/view", params=image)
                out.raise_for_status()
                if not out.content.startswith(b"\x89PNG"):
                    raise ValueError()
                return Response(out.content, media_type="image/png")
    except Exception as exc:
        raise HTTPException(
            502, "ComfyUI iş akışı başarısız. Sunucu günlüğünü kontrol edin."
        ) from exc
    raise HTTPException(
        504, "Görsel bekleme süresi doldu. ComfyUI kuyruğunu kontrol edin."
    )
