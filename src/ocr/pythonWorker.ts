export const OCR_WORKER = String.raw`
import json, os, sys
from pathlib import Path

action, model = sys.argv[1:3]

def files_below(directory):
    return [str(p.resolve()) for p in Path(directory).rglob("*") if p.is_file()]

if action == "prepare":
    if model == "ocria-nano":
        from liteparse import models
        models.pull("ocria-nano")
        files = files_below(os.environ["LITEPARSE_MODEL_DIR"])
        names = {Path(p).name for p in files}
        if not {"det.onnx", "router.onnx", "rec_latin.onnx"}.issubset(names) or not ({"tablenet.onnx", "tablenet.bin"} & names):
            raise RuntimeError("The OCRia model download is incomplete.")
    elif model == "granite-docling-500m":
        from huggingface_hub import snapshot_download
        from transformers import AutoProcessor, AutoModelForImageTextToText
        snapshot = snapshot_download("ibm-granite/granite-docling-v2-500m", allow_patterns=["*.json", "*.safetensors", "*.jinja"])
        AutoProcessor.from_pretrained(snapshot, local_files_only=True)
        AutoModelForImageTextToText.from_pretrained(snapshot, local_files_only=True)
        files = files_below(snapshot)
        # Also validate the exact Docling integration used for conversion.
        from docling.datamodel.pipeline_options import VlmConvertOptions
        from docling.datamodel.vlm_engine_options import TransformersVlmEngineOptions
        VlmConvertOptions.from_preset("granite_docling_v2_500m", engine_options=TransformersVlmEngineOptions())
    else:
        raise RuntimeError("Unknown OCR model.")
    print(json.dumps({"files": files}))
elif action == "convert":
    source, output = sys.argv[3:5]
    if model == "ocria-nano":
        from liteparse import LiteParse
        markdown = LiteParse(ocr_backend="ocria-nano", output_format="markdown").parse(source).text
    elif model == "granite-docling-500m":
        from docling.datamodel.base_models import InputFormat
        from docling.datamodel.pipeline_options import VlmConvertOptions, VlmPipelineOptions
        from docling.datamodel.vlm_engine_options import TransformersVlmEngineOptions
        from docling.document_converter import DocumentConverter, PdfFormatOption
        from docling.pipeline.vlm_pipeline import VlmPipeline
        from docling_core.types.doc import ImageRefMode
        options = VlmPipelineOptions(vlm_options=VlmConvertOptions.from_preset(
            "granite_docling_v2_500m", engine_options=TransformersVlmEngineOptions()))
        options.accelerator_options.device = "cpu"
        converter = DocumentConverter(format_options={InputFormat.PDF: PdfFormatOption(
            pipeline_cls=VlmPipeline, pipeline_options=options)})
        result = converter.convert(source=source)
        status = getattr(result.status, "value", str(result.status))
        if status != "success":
            raise RuntimeError("Docling did not convert every page successfully: " + status)
        markdown = result.document.export_to_markdown(image_mode=ImageRefMode.PLACEHOLDER)
    else:
        raise RuntimeError("Unknown OCR model.")
    if not isinstance(markdown, str) or not markdown.strip():
        raise RuntimeError("OCR returned no Markdown text.")
    encoded = markdown.encode("utf-8")
    if len(encoded) > 20 * 1024 * 1024 or b"\x00" in encoded:
        raise RuntimeError("Markdown output is invalid or larger than 20 MiB.")
    with open(output, "xb") as target:
        target.write(encoded)
    print(json.dumps({"converted": True}))
else:
    raise RuntimeError("Unknown OCR action.")
`;
