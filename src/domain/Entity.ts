/**
 * Base type for everything stored in a repository.
 *
 * @typeParam ID type of the unique identifier
 */
export interface Entity<ID> {
  id: ID;
}
