export class BlocklistChecker {
  private patterns: RegExp[] = [];

  loadBlocklist(terms: string[]): void {
    this.patterns = terms.map(
      (term) => new RegExp(`\\b${this.escapeRegex(term)}\\b`, 'gi'),
    );
  }

  check(content: string): { passed: boolean; violations: string[] } {
    const violations: string[] = [];

    for (const pattern of this.patterns) {
      const matches = content.match(pattern);
      if (matches) {
        violations.push(...matches);
      }
    }

    return {
      passed: violations.length === 0,
      violations,
    };
  }

  private escapeRegex(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
