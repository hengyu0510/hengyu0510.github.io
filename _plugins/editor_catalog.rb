# frozen_string_literal: true

require "json"

class EditorCatalog < Jekyll::Generator
  def generate(site)
    articles = site.posts.docs.select(&:write?).sort_by { |post| [post.date, post.path] }.reverse.map do |post|
      {
        name: File.basename(post.path),
        title: post.data.fetch("title"),
        url: post.url,
        text: File.binread(post.path).force_encoding("UTF-8")
      }
    end
    page = Jekyll::PageWithoutAFile.new(site, site.source, "editor", "catalog.json")
    page.data["layout"] = nil
    page.data["render_with_liquid"] = false
    page.content = JSON.generate(articles)
    site.pages << page
  end
end
