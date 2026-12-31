// Each model runs on a small program (WebAssembly) that WebLLM downloads
// from GitHub, from a branch whose files could change. These are the hashes
// of the files WebLLM 0.2.84 was released with; WebLLM refuses a file that
// doesn't match.
//
// When updating WebLLM: node tools/hash-model-libraries.js <folder> prints
// the list for the new version. tests/unit/libraries.spec.js checks that
// every model in worker.js has one.
export const MODEL_LIBRARY_HASHES = {
  "Llama-3.2-1B-Instruct-q4f16_1_cs1k-webgpu.wasm": "sha384-FE6OHNOa5UQUu6yX424k+GnvFPJO/1zJDsaMcCP9hrWmaTrEXqnmq3hPfbUl+EoA",
  "Llama-3.2-1B-Instruct-q4f32_1_cs1k-webgpu.wasm": "sha384-zurDgzF4AAYuolHR+1S/Eo2WLW2V5q3lL1u9N5ZYnCv3XrTsJQjJto4Xrc/hTtkP",
  "Llama-3.2-3B-Instruct-q4f16_1_cs1k-webgpu.wasm": "sha384-7Bxifl1BcteZCnx5JLCxrHbukK1RErD7g57W2QjQFOifo1POe/lk2dqpPtrahqxN",
  "Llama-3.2-3B-Instruct-q4f32_1_cs1k-webgpu.wasm": "sha384-1t9DL14wzUBZ/uVUsBA0bC/XblCjUThDFUBaXZE5NXHarp/dWJPwWt7zPGBS9k8S",
  "Llama-3_1-8B-Instruct-q4f16_1_cs1k-webgpu.wasm": "sha384-q5bPdsL3NtVf8RhnNTA61CoZr0mCvFaBMOss71nAoYivIrgqwT5BBKmW4o4HP51S",
  "Llama-3_1-8B-Instruct-q4f32_1_cs1k-webgpu.wasm": "sha384-5p/U1oMIA+dliaw5SUg0S47MJ9IMsaVS90p9gGQedb7imXDA3uhjEWkIokgXravV",
  "Ministral-3-3B-Instruct-2512-BF16-q4f16_1_cs1k-webgpu.wasm": "sha384-+DljySl1sbk5Gze5//wZip7cmdnAav7F5/xvkKXk97EkRR5IRrmuKdUv3rn/lOeK",
  "Ministral-3-3B-Instruct-2512-BF16-q4f32_1_cs1k-webgpu.wasm": "sha384-gvat9SEaFXdcqm2ZJ7l3Vsbwj66UvI1NTk5h8Pcmg5vGpVVmErkBub+4v5ch1d/l",
  "Mistral-7B-Instruct-v0.3-q4f32_1_cs1k-webgpu.wasm": "sha384-T8Shb3AL/3jmuqL/1QGvfV6YakPo3q1Vh+O3BVroZzgt8tm6rt7A1d41pm9yig04",
  "OLMo-2-0425-1B-Instruct-q4f16_1_cs1k-webgpu.wasm": "sha384-i30AbHOPSHXAZ+cnuSC0tqKXfEnMo19tmRDzCXMZgVWEt5KA4cdpnA5YoE3HRvFy",
  "OLMo-2-0425-1B-Instruct-q4f32_1_cs1k-webgpu.wasm": "sha384-jr1cwMxJdFvkcb1y86Cb089wpr34KE7mQIRlpDtW2NJbkka1Nvl6KpAgvbPOWbPm",
  "Phi-3.5-mini-instruct-q4f16_1_cs1k-webgpu.wasm": "sha384-ZsCU0WWfAD1sGSTlhh61pbIEKCU18TIRlaIt/q83ACaGE9+J8EIXXbSzMLqehAlb",
  "Phi-3.5-mini-instruct-q4f32_1_cs1k-webgpu.wasm": "sha384-/uVK7eFsFydq2KIIfodnmFGuvtJSYJQqh3g+m5ZXp0FitCA7vt5Swo7JXjT5qs9i",
  "Phi-4-mini-instruct-q4f16_1_cs1k-webgpu.wasm": "sha384-V3IKOnrHSsI+sJgTxgcynPStZrWP29JSoNjBqxuU4pBkyt6Cd2qwz5rzhoOPgxJE",
  "Phi-4-mini-instruct-q4f32_1_cs1k-webgpu.wasm": "sha384-osI42Y+wCF2t0938bAgW4PEpuPBgcFgxPVp+NLh0kA4zEM1QkJpo+SZETFEudtGc",
  "Qwen2-0.5B-Instruct-q4f16_1_cs1k-webgpu.wasm": "sha384-EbQ0m5GmkCfW9TT8tGiK1Vt7Wt7IYH4ANSayiQrmzpi1jV5GGmRHRLf3zdmHVA83",
  "Qwen2-0.5B-Instruct-q4f32_1_cs1k-webgpu.wasm": "sha384-UqHvviv6OuEwMAJM7+/4QR93FS3LZ5vOT9UBkrYNoX1Uw/vw8qX+DVnhPuX1spLW",
  "Qwen2-1.5B-Instruct-q4f16_1_cs1k-webgpu.wasm": "sha384-FBvWNtRNIYDNCzQgX2mqvP9zNj49hM0VsGivHw5Jl+LESLn5cnajYCei4ahrC3PI",
  "Qwen2-1.5B-Instruct-q4f32_1_cs1k-webgpu.wasm": "sha384-4bE5YOFw2z0lMYDlmOPX+YD0w2DDb24yQ3fTW2r/WQXvf9xORbLcPKIH6VnFtYv5",
  "Qwen2-7B-Instruct-q4f16_1_cs1k-webgpu.wasm": "sha384-G4YNX5g2Vr8vWD+2yLLqwEbTsmJcGudumAQy0NZjnSvrAMXtZ9enKkJVCsMwVDIC",
  "Qwen2-7B-Instruct-q4f32_1_cs1k-webgpu.wasm": "sha384-xTD82drjlyhxLNC5S5940oK5Y6IE2B749B4t+Up852ZFLfGx7oPf6UJ0/QQNOOAX",
  "Qwen2.5-3B-Instruct-q4f16_1_cs1k-webgpu.wasm": "sha384-y8Wm27dNHemQp1TCUevpWYJvpZ9nQREi6HTFAAfMxIyNWPNmsXcQMqSYo5NAEeOD",
  "Qwen2.5-3B-Instruct-q4f32_1_cs1k-webgpu.wasm": "sha384-cIkTfTTWIu3BrmyQ0tW7M/w25TP3Zb1kLshM+CA1WDsjm7QNZ/ugZLZdIgGah+zY",
  "Qwen3-0.6B-q4f16_1_cs1k-webgpu.wasm": "sha384-/1lwl1XGZwvnrO/NGS5Vn0TBRBcOecaSo6tcVrmEwp5dYOmXWask7TkWfI0Ehw6v",
  "Qwen3-0.6B-q4f32_1_cs1k-webgpu.wasm": "sha384-mg0T0ofljcXkxS1VO3YYhwqiEua9oZ2iUfSuumWm4maNjpfQOCGNSzOOR6LklSuP",
  "Qwen3-1.7B-q4f16_1_cs1k-webgpu.wasm": "sha384-7QJDec7NGvNVHjD9ZRdHNFxHlk/iXvbqQ7xDxoO6lpVF7/GmSvWboR66CTWhsRL8",
  "Qwen3-1.7B-q4f32_1_cs1k-webgpu.wasm": "sha384-sR1ZYwCEI/t7jgdvXKfv4jHpgCPkGNDhUUUR/QMqxx8n1+Y6bOpC1VMvltRJ3zG3",
  "Qwen3-4B-q4f16_1_cs1k-webgpu.wasm": "sha384-QB/WFnhX7QZqBd40Q9xBb2zuTizKdvrjjH17IaigUbSuqhrLSogN8Hv8uHPlBzlO",
  "Qwen3-4B-q4f32_1_cs1k-webgpu.wasm": "sha384-kiyHcuXcq51sUUFAXWw317RyRutwmQVx96/w26d3LzwioRqGZh9OwbeA5jxwlAYC",
  "Qwen3-8B-q4f16_1_cs1k-webgpu.wasm": "sha384-6bGAL0pG3WEWB7yrqpOAjrBhPJnlUE96aOu/pmWa6RhxJbydt6MA+eS9E5sbolKz",
  "Qwen3-8B-q4f32_1_cs1k-webgpu.wasm": "sha384-TxbKzbX+ELaFshLUmHq4nINYT6ATz4TYvS6Mdb6ZyY8Fhpv9/LQSiaTpKI7oRpe7",
  "Qwen3.5-0.8B-q4f16_1_cs1k-webgpu.wasm": "sha384-wMwqux6WgTQR3oxvrNaghOR2qkY2WTdPJ/I9ozZZc77irEyT5vkA9X0A02Bg2otz",
  "Qwen3.5-0.8B-q4f32_1_cs1k-webgpu.wasm": "sha384-9yqnI5EN6ZBgHIPY7SNan31HQs7XDOYEKKbLrhf2DPWxz1FOLHz7Tq3qAQhk1oek",
  "Qwen3.5-2B-q4f16_1_cs1k-webgpu.wasm": "sha384-QY469dRdKf3yCp2uRS64vTZb328DQdsuN/xZb5yGxRQRkZjVumNN6VGdAljztMm1",
  "Qwen3.5-2B-q4f32_1_cs1k-webgpu.wasm": "sha384-KfUitOFMTYoRjBllhAcPj2piD0nCYGLUrfVNWt+L4d8zTO2YvZbE2riuLTYRcDnT",
  "Qwen3.5-4B-q4f16_1_cs1k-webgpu.wasm": "sha384-OblaQ/2n5XHavGaSwjrel43izCBU11XLl7KRKvMahUuo5Y2vGrQZhnxBeC4NM5Dz",
  "Qwen3.5-4B-q4f32_1_cs1k-webgpu.wasm": "sha384-sjGcHBszCTLXrgKdmH/2QHh8r+AVksWai2xfooiNcthntFkSiyiUm9LgakXXhesq",
  "Qwen3.5-9B-q4f16_1_cs1k-webgpu.wasm": "sha384-TCejcRuSmbdtQ+eFFb3S+22K1szZ1SvSFZAslvdPID1oE+rAIjOdfp/77xRcpGsf",
  "Qwen3.5-9B-q4f32_1_cs1k-webgpu.wasm": "sha384-D/QZuVgJtEf1zp4k4j1ouywvRGk61jNVftSilfdvuM2zVH8eNOLYTJ3pTSB/aJBS",
  "SmolLM2-1.7B-Instruct-q4f16_1_cs1k-webgpu.wasm": "sha384-thv/05JlnLqMhGs98Q3G8DqhwA3yKQzhFKIMR4rXN9pXAh6SHC4vIwEeyr6xAH7o",
  "SmolLM2-1.7B-Instruct-q4f32_1_cs1k-webgpu.wasm": "sha384-3FqaE5ZZyRc8aITsAs+KgvXgXGCrrA3FxWsq2qo6ZKbEwd6RJKdnkh8Wyq3RL2n7",
  "SmolLM2-135M-Instruct-q0f32_cs1k-webgpu.wasm": "sha384-h4j435HN0SbVggQfmvXVI89+uxTXpVF94uoLzDC8cnKMhwkfiukbjjs6IcPIMllp",
  "SmolLM2-360M-Instruct-q0f32_cs1k-webgpu.wasm": "sha384-PsXEbMhhcSlM00i0JoLUMHRadRY9pCzzQ0K9n9t9a8t1jJUClpN2q07kiG8s4dpb",
  "SmolLM2-360M-Instruct-q4f32_1_cs1k-webgpu.wasm": "sha384-y/4SZoZDICAKrVDBR1rfjT+OgHu5gaf006W4/8Dl7TvisnNGnNmm60M5Zg1gAZiz",
  "TinyLlama-1.1B-Chat-v1.0-q4f32_1_cs1k-webgpu.wasm": "sha384-VcIWqwAXIFpS1tQpFRkPBmP129cPS446L0y1Eqb4JTI6SWXHbgL1RjZ/mO0YuYQr",
  "gemma-2-2b-it-q4f16_1_cs1k-webgpu.wasm": "sha384-79YpwOOX4s2aYe6oJx5xGkDvyIegXR+EIztjb2WKa3jRpDigRz1oF765CcS6rxEp",
  "gemma-2-2b-it-q4f32_1_cs1k-webgpu.wasm": "sha384-PEbUsQjQEyvmPAAN9DJJeIsRatuV+UC36xHrq82P+HrWSmqjIA+FpbckKXsrccgy",
  "gemma-2-9b-it-q4f16_1_cs1k-webgpu.wasm": "sha384-AZC5JRPqlGbH8m0O7ukVU1PWauVSNWnFsLAY0GNA5+IugkMu3eAU1YCCM5v1zKEb",
  "gemma-2-9b-it-q4f32_1_cs1k-webgpu.wasm": "sha384-O44yi9w8FDPV4qWI36td/7ImcXnfZlKY3hk4KMH122B087PtVfNwofA21Ve20X3w",
  "gemma3-1b-it-q4f16_1_cs1k-webgpu.wasm": "sha384-SiXN2Oy6qiK59NaOofdJvvOZ8M3k12l9GXkNkizNddPQyIUFMQ+dH46lFSFYTExZ",
  "stablelm-2-zephyr-1_6b-q4f16_1_cs1k-webgpu.wasm": "sha384-HLpplZD/q8QxJfWXWXyL17RmI7yMGo6MtLSurTn7K8Y7fegz1zAelhyjDDK+aoYP",
  "stablelm-2-zephyr-1_6b-q4f32_1_cs1k-webgpu.wasm": "sha384-dVDy1xi10j3IGXyDDWRwG1C2p5jbNRDs+6Ot2r9KSg48YeXvxrFXBsNTgMlNNgLQ",
};

// WebLLM's list of models, with the hash of each one's program
export function withLibraryHashes(appConfig) {
  return {
    ...appConfig,
    model_list: appConfig.model_list.map(model => {
      const hash = MODEL_LIBRARY_HASHES[(model.model_lib || "").split("/").pop()];
      return hash ? { ...model, integrity: { ...model.integrity, model_lib: hash } } : model;
    }),
  };
}
