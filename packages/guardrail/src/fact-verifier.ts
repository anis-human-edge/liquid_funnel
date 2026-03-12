export interface ContentLibraryEntry {
  content: string;
  category: string;
}

export class FactVerifier {
  private library: ContentLibraryEntry[] = [];

  loadLibrary(entries: ContentLibraryEntry[]): void {
    this.library = entries;
  }

  verify(content: string): { passed: boolean; flaggedClaims: string[] } {
    const flaggedClaims: string[] = [];

    // Extract potential claims (numbers, percentages, company names)
    const numberClaims = content.match(/\d+[\d,.]*%?\s*(?:hours?|days?|weeks?|months?|years?|companies|customers|users|savings?|increase|decrease|improvement|reduction)/gi) || [];
    const dollarClaims = content.match(/\$[\d,.]+(?:\s*\/\s*\w+)?/gi) || [];

    const allClaims = [...numberClaims, ...dollarClaims];

    for (const claim of allClaims) {
      const isGrounded = this.library.some((entry) =>
        entry.content.toLowerCase().includes(claim.toLowerCase()),
      );
      if (!isGrounded) {
        flaggedClaims.push(claim);
      }
    }

    return {
      passed: flaggedClaims.length === 0,
      flaggedClaims,
    };
  }
}
