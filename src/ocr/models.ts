export const OCR_MODELS = [
  { id: "ocria-nano", label: "OCRia-nano-1", download: "60–75 MB models + ONNX Runtime; LiteParse and Python environment are additional",
    license: "https://huggingface.co/llamaindex/OCRia-nano-1/blob/main/LICENSE", packages: ["liteparse==2.21.5"] },
  { id: "granite-docling-500m", label: "Granite Docling V2 500M", download: "1.15 GB model weights; Docling, PyTorch and Python environment are additional",
    license: "https://huggingface.co/ibm-granite/granite-docling-v2-500m#license", packages: ["docling[vlm]==2.155.0", "transformers==5.23.0"] },
] as const;

export type OcrModelId = typeof OCR_MODELS[number]["id"];
export interface OcrSettings {
  readonly enabled: boolean;
  readonly model: OcrModelId | null;
}

export function isOcrModel(value: unknown): value is OcrModelId {
  return OCR_MODELS.some((model) => model.id === value);
}
