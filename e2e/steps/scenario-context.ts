export class ScenarioContext {
  #cameFromNodeId: string | null = null;
  #endItemNodeId: string | null = null;
  #opened: string | null = null;

  set openedPath(value: string) {
    this.#opened = value;
  }

  get openedPath(): string {
    if (this.#opened === null) {
      throw new Error('The scenario has not opened an item yet.');
    }
    return this.#opened;
  }

  set endItemNodeId(value: string) {
    this.#endItemNodeId = value;
  }

  get endItemNodeId(): string {
    if (this.#endItemNodeId === null) {
      throw new Error('The scenario has not opened an end item yet.');
    }
    return this.#endItemNodeId;
  }

  set cameFromNodeId(value: string) {
    this.#cameFromNodeId = value;
  }

  get cameFromNodeId(): string {
    if (this.#cameFromNodeId === null) {
      throw new Error('The scenario has not opened an item below the top level yet.');
    }
    return this.#cameFromNodeId;
  }

}
