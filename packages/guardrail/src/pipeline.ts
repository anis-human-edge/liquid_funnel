import type { ToneOfVoice } from '@liquid/shared';
import type { LLMGateway } from '@liquid/llm-gateway';
import { BlocklistChecker } from './blocklist';
import { FactVerifier, type ContentLibraryEntry } from './fact-verifier';
import { ToneChecker } from './tone-checker';

export interface GuardrailResult {
  passed: boolean;
  blocklistResult: { passed: boolean; violations: string[] };
  factResult: { passed: boolean; flaggedClaims: string[] };
  toneResult?: { passed: boolean; score: number; feedback: string };
}

export class GuardrailPipeline {
  private blocklist: BlocklistChecker;
  private factVerifier: FactVerifier;
  private toneChecker: ToneChecker;

  constructor(llm: LLMGateway) {
    this.blocklist = new BlocklistChecker();
    this.factVerifier = new FactVerifier();
    this.toneChecker = new ToneChecker(llm);
  }

  configure(params: {
    blocklistTerms: string[];
    contentLibrary: ContentLibraryEntry[];
  }): void {
    this.blocklist.loadBlocklist(params.blocklistTerms);
    this.factVerifier.loadLibrary(params.contentLibrary);
  }

  async validate(
    content: string,
    options: {
      checkTone?: boolean;
      targetTone?: ToneOfVoice;
    } = {},
  ): Promise<GuardrailResult> {
    // Stage 1: Blocklist check (synchronous, <1ms)
    const blocklistResult = this.blocklist.check(content);
    if (!blocklistResult.passed) {
      return {
        passed: false,
        blocklistResult,
        factResult: { passed: true, flaggedClaims: [] },
      };
    }

    // Stage 2: Fact verification (RAG lookup, <50ms)
    const factResult = this.factVerifier.verify(content);

    // Stage 3: Tone check (async, non-blocking for streaming)
    let toneResult: GuardrailResult['toneResult'];
    if (options.checkTone && options.targetTone) {
      toneResult = await this.toneChecker.check(content, options.targetTone);
    }

    return {
      passed: blocklistResult.passed && factResult.passed,
      blocklistResult,
      factResult,
      toneResult,
    };
  }
}
