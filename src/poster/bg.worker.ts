/// Portrait matting in a worker, so the page stays responsive while the model runs.
/// Model: Xenova/modnet (Apache-2.0), fetched from Hugging Face once and cached by the browser.
import { AutoModel, AutoProcessor, RawImage, type PreTrainedModel, type Processor, type ProgressInfo } from '@huggingface/transformers'

export type BgRequest = { id: number; image: Blob }
export type BgReply =
  | { id: number; type: 'download'; percent: number }
  | { id: number; type: 'run' }
  | { id: number; type: 'done'; mask: Uint8Array; width: number; height: number }
  | { id: number; type: 'error'; message: string }

const MODEL = 'Xenova/modnet'
let loading: Promise<[PreTrainedModel, Processor]> | null = null

const send = (reply: BgReply, transfer: Transferable[] = []) => (self as unknown as Worker).postMessage(reply, transfer)

function load(id: number) {
  loading ??= Promise.all([
    AutoModel.from_pretrained(MODEL, {
      dtype: 'fp32',
      progress_callback: (p: ProgressInfo) => {
        if (p.status === 'progress' && p.file.endsWith('.onnx')) send({ id, type: 'download', percent: Math.round(p.progress) })
      },
    }),
    AutoProcessor.from_pretrained(MODEL),
  ]).catch((e) => {
    loading = null // allow a retry, for example after coming back online
    throw e
  })
  return loading
}

async function matte({ id, image }: BgRequest) {
  try {
    const [model, processor] = await load(id)
    send({ id, type: 'run' })
    const raw = (await RawImage.fromBlob(image)).rgb()
    const { pixel_values } = await processor(raw)
    const { output } = await model({ input: pixel_values })
    const mask = await RawImage.fromTensor(output[0].mul(255).to('uint8')).resize(raw.width, raw.height)
    const bytes = new Uint8Array(mask.data)
    send({ id, type: 'done', mask: bytes, width: mask.width, height: mask.height }, [bytes.buffer])
  } catch (e) {
    send({ id, type: 'error', message: e instanceof Error ? e.message : String(e) })
  }
}

// One photo at a time: an ONNX session cannot run two inputs at once.
let queue = Promise.resolve()
self.onmessage = ({ data }: MessageEvent<BgRequest>) => {
  queue = queue.then(() => matte(data))
}
