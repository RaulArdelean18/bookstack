import { cacheLife } from "next/cache";
import { bookService } from "../../service/container";

/**
 * Loads the genres for the menu. Counting them reads every book and the result
 * rarely changes, so it is cached.
 *
 * @returns every genre with its number of books
 */
export async function getGenres() {
  "use cache";
  cacheLife("hours");
  return bookService.getGenres();
}
