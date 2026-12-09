# frozen_string_literal: true

require "fileutils"
require "tmpdir"
require "jekyll"
require "nokogiri"
require "base64"
require "json"

root = File.expand_path("..", __dir__)
Dir.mktmpdir("manuscripts-test-") do |source|
  %w[_config.yml _layouts _plugins index.html].each do |entry|
    FileUtils.cp_r(File.join(root, entry), source)
  end
  posts = File.join(source, "writing", "_posts")
  FileUtils.mkdir_p(File.join(posts, "figures"))
  image = File.join(posts, "figures", "small plot.png")
  File.binwrite(image, Base64.decode64("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+VrDkAAAAASUVORK5CYII="))
  first = File.join(posts, "2020-01-01-example.md")
  second = File.join(posts, "2020-01-02-second.md")
  raw = <<~'MARKDOWN'
    # Editable title

    [Homepage](../../#notes) and [full image](figures/small%20plot.png).

    ![A plot](figures/small%20plot.png)

    *Original caption.*

    [Next](./2020-01-02-second.md?mode=read#result)

    A set $S=\{1,\$2\}$ and its source `$S=\{1,\$2\}$`.

    ~~~md
    {{ site.title }} [example](./missing.md)
    ~~~
  MARKDOWN
  File.write(first, raw)
  File.write(second, "# Second\n\n## Result\n")
  File.write(File.join(posts, "2020-01-03-hidden.md"), "---\npublished: false\n---\n# Hidden\n")
  out = File.join(source, "_site")
  site = Jekyll::Site.new(Jekyll.configuration(
    "source" => source, "destination" => out, "config" => File.join(source, "_config.yml"),
    "baseurl" => "/preview", "quiet" => true, "disable_disk_cache" => true
  ))

  site.process
  page_path = File.join(out, "posts", "2020-01-01-example", "index.html")
  html = File.read(page_path)
  page = Nokogiri::HTML5(html)
  home = Nokogiri::HTML5(File.read(File.join(out, "index.html")))
  raise "Notes entry" unless home.at_css('a[href="/preview/posts/2020-01-01-example/"]').text == "Editable title"
  raise "Duplicate or missing title" unless page.css("h1").map(&:text) == ["Editable title"]
  links = page.css(".post-content a").to_h { |a| [a.text, a["href"]] }
  raise "Homepage link" unless links["Homepage"] == "/preview/#notes"
  raise "Image link" unless links["full image"] == "/preview/writing/_posts/figures/small%20plot.png"
  raise "Relative post link" unless links["Next"] == "/preview/posts/2020-01-02-second/?mode=read#result"
  raise "Caption" unless page.at_css("figure figcaption").text == "Original caption."
  img = page.at_css("figure img")
  raise "Relative image" unless img["src"] == "/preview/writing/_posts/figures/small%20plot.png"
  raise "Image asset" unless File.binread(File.join(out, "writing/_posts/figures/small plot.png")) == File.binread(image)
  raise "Literal code" unless page.at_css("pre code").text.include?("{{ site.title }} [example](./missing.md)")
  set_example = page.css(".post-content p").find { |p| p.text.start_with?("A set ") }
  raise "TeX braces lost" unless set_example.text.include?('\(S=\{1,\$2\}\)')
  raise "Literal inline code changed" unless set_example.at_css("code").text == '$S=\{1,\$2\}$'
  raise "Manuscript published as a file" unless Dir.glob(File.join(out, "writing", "**", "*.md")).empty?
  catalog = -> { JSON.parse(File.read(File.join(out, "editor", "catalog.json"))) }
  entry = catalog.call.find { |item| item["name"] == File.basename(first) }
  raise "Writing desk changed the raw manuscript" unless entry && entry["text"] == raw && entry["url"] == "/posts/2020-01-01-example/"
  raise "Writing desk exposed an unpublished file" unless catalog.call.size == 2

  site.process
  raise "Build modified the manuscript" unless File.read(first) == raw
  raise "Repeated build differed" unless File.read(page_path) == html

  File.write(first, "# Revised title\n\nEdited paragraph.\n")
  File.delete(second)
  site.process
  updated = Nokogiri::HTML5(File.read(page_path))
  raise "Edit lost" unless updated.at_css("h1").text == "Revised title" && updated.at_css(".post-content p").text == "Edited paragraph."
  raise "Deleted post still published" if File.exist?(File.join(out, "posts", "2020-01-02-second", "index.html"))
  entries = catalog.call
  raise "Stale writing desk catalog" unless entries.one? && entries.first["text"] == File.read(first)
  raise "Unused attachment still published" if File.exist?(File.join(out, "writing/_posts/figures/small plot.png"))
end
puts "Manuscript publishing checks passed."
