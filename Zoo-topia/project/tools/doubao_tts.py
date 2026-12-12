"""Doubao TTS 2.0 HTTP client; credentials stay in the local environment."""
import base64
import json
import os
from urllib import error, request
from uuid import uuid4

ENDPOINT = 'https://openspeech.bytedance.com/api/v3/tts/unidirectional'


def load_config(path):
    config = {}
    if path.is_file():
        for line in path.read_text(encoding='utf-8-sig').splitlines():
            line = line.strip()
            if not line or line.startswith('#') or '=' not in line:
                continue
            key, value = line.removeprefix('export ').split('=', 1)
            config[key.strip()] = value.strip().strip('\"\'')
    config.update({k: v for k, v in os.environ.items() if k.startswith('DOUBAO_')})
    return config


def synthesize(params, config, timeout):
    secret = config['DOUBAO_API_KEY']
    request_id = str(uuid4())
    req = request.Request(ENDPOINT,
        data=json.dumps({'req_params': params}, ensure_ascii=False).encode('utf-8'),
        headers={'Content-Type': 'application/json', 'X-Api-Key': secret,
                 'X-Api-Resource-Id': config.get('DOUBAO_TTS_RESOURCE_ID', 'seed-tts-2.0'),
                 'X-Api-Request-Id': request_id})
    chunks, finished = [], False
    try:
        with request.urlopen(req, timeout=timeout) as response:
            for raw in response:
                if not raw.strip():
                    continue
                event = json.loads(raw)
                if event.get('code') not in (0, 20000000):
                    raise RuntimeError(f"API {event.get('code')}: {event.get('message')}")
                if event.get('data'):
                    chunks.append(base64.b64decode(event['data'], validate=True))
                if event.get('code') == 20000000:
                    finished = True
                    break
    except error.HTTPError as exc:
        raise RuntimeError(f'HTTP {exc.code}: ' + exc.read(8192).decode(errors='replace').replace(secret, '[REDACTED]')) from None
    except Exception as exc:
        raise RuntimeError(str(exc).replace(secret, '[REDACTED]')) from None
    if not finished or not chunks or not any(chunks):
        raise RuntimeError('Incomplete or empty audio response; no recording was saved.')
    return b''.join(chunks), {'request_id': request_id}
