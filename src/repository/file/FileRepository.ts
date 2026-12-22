import { readFile, rename, writeFile } from "node:fs/promises";
import type { Entity } from "../../domain/Entity";
import { RepositoryError } from "../../exceptions/RepositoryError";
import { InMemoryRepository } from "../memory/InMemoryRepository";

/** Keeps entities in memory and mirrors every change to a JSON file. */
export class FileRepository<E extends Entity<number>> extends InMemoryRepository<E> {
  private loading: Promise<void> | null = null;
  private writes: Promise<void> = Promise.resolve();

  constructor(private readonly path: string) {
    super();
  }

  async findOne(id: number): Promise<E | null> {
    await this.load();
    return super.findOne(id);
  }

  async findAll(): Promise<E[]> {
    await this.load();
    return super.findAll();
  }

  async save(entity: Omit<E, "id">): Promise<E> {
    await this.load();
    const saved = await super.save(entity);
    await this.persist();
    return saved;
  }

  async update(entity: E): Promise<E | null> {
    await this.load();
    const updated = await super.update(entity);
    if (updated) await this.persist();
    return updated;
  }

  async delete(id: number): Promise<E | null> {
    await this.load();
    const deleted = await super.delete(id);
    if (deleted) await this.persist();
    return deleted;
  }

  private load(): Promise<void> {
    this.loading ??= this.readEntities();
    return this.loading;
  }

  private async readEntities(): Promise<void> {
    try {
      this.addAll(JSON.parse(await readFile(this.path, "utf8")) as E[]);
    } catch (error) {
      // A missing file just means nothing has been saved yet.
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
      throw new RepositoryError(`Could not read ${this.path}`, error);
    }
  }

  // Writes are queued so two saves never write the file at the same time.
  private persist(): Promise<void> {
    const write = this.writes.then(() => this.writeEntities());
    this.writes = write.catch(() => undefined);
    return write;
  }

  private async writeEntities(): Promise<void> {
    const tempPath = `${this.path}.tmp`;
    try {
      await writeFile(tempPath, JSON.stringify([...this.entities.values()], null, 2));
      await rename(tempPath, this.path);
    } catch (error) {
      throw new RepositoryError(`Could not write ${this.path}`, error);
    }
  }
}
