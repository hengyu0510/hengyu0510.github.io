# frozen_string_literal: true

require "addressable/uri"
require "kramdown-parser-gfm"
require "nokogiri"
require "pathname"

class Kramdown::Parser::ManuscriptGFM < Kramdown::Parser::GFM
  # GFM otherwise consumes TeX's \{ and \} before MathJax receives the formula.
  TEX_CHAR = /(?:\\[^\n]|[^\\$\n])/
  TEX_WITH_BRACES = /(?<![\\$])\$(?![\s$])(?=#{TEX_CHAR}*?\\[{}])(#{TEX_CHAR}+)(?<!\s)\$(?!\$)/
  define_parser(:manuscript_tex_braces, TEX_WITH_BRACES, '\$', :parse_inline_math)

  def initialize(source, options)
    super
    @span_parsers << :manuscript_tex_braces
  end
end

module Manuscripts
  module_function

  # Use the Markdown title both on the homepage and in the post header.
  # Work on Jekyll's in-memory document so the manuscript stays editable.
  def prepare(site)
    site.posts.docs.each do |post|
      heading = post.content.match(/\A\uFEFF?(?:[ \t]*\r?\n)* {0,3}#[ \t]+(.+?)[ \t]*\r?$(?:\r?\n)?/)
      next unless heading

      post.data["title"] = heading[1].sub(/[ \t]+#+\z/, "")
      post.content = heading.post_match
    end

    files = site.static_files + site.pages + site.posts.docs
    site.data["manuscript_urls"] = files.to_h do |file|
      [File.expand_path(file.path, site.source), file.url]
    end
  end

  def render(post)
    site = post.site
    format = site.data.fetch("manuscript_format", {}).fetch(post.basename_without_ext, {})
    body = Nokogiri::HTML5.fragment(post.content)
    body.css("a[href], img[src]").each do |node|
      adapt_link(node, post, format)
    end

    body.css("p > img").each_with_index do |image, index|
      paragraph = image.parent
      next unless only_element(paragraph) == image

      paragraph.add_class("lecture-figure")
      image["loading"] ||= "lazy" if index.positive?
      caption = paragraph.next_element
      emphasis = only_element(caption) if caption&.name == "p"
      next unless emphasis&.name == "em"

      paragraph.name = "figure"
      caption.name = "figcaption"
      emphasis.replace(emphasis.children)
      paragraph.add_child(caption)
    end

    body.css("h2[id], h3[id], h4[id]").each do |heading|
      code = heading.next_element
      if heading.text == format["fold_code"] && code&.at_css("pre code")
        details = Nokogiri::XML::Node.new("details", body.document)
        heading.replace(details)
        heading.name = "summary"
        details.add_child(heading)
        details.add_child(code)
      end

      old_id = format.fetch("heading_ids", {})[heading.text]
      next unless old_id && old_id != heading["id"]

      # Both the original published anchor and a normal Markdown fragment work.
      anchor = Nokogiri::XML::Node.new("span", body.document)
      anchor["id"] = heading["id"]
      heading["id"] = old_id
      heading.add_child(anchor)
    end
    post.content = body.to_html
  end

  def only_element(parent)
    children = parent.children.reject { |child| child.text? && child.text.strip.empty? }
    children.first if children.size == 1 && children.first.element?
  end

  def adapt_link(node, post, format)
    site = post.site
    attribute = node.name == "img" ? "src" : "href"
    value = node[attribute]
    return if value.start_with?("//", "#", "?") || value.match?(/\A[a-z][a-z0-9+.-]*:/i)

    uri = Addressable::URI.parse(value.tr("\\", "/"))
    return if uri.path.to_s.empty?

    path = Addressable::URI.unencode_component(uri.path)
    source = if path.start_with?("/")
               File.expand_path(path.delete_prefix("/"), site.source)
             else
               File.expand_path(path, File.dirname(post.path))
             end
    urls = site.data.fetch("manuscript_urls")
    target = urls[source] || urls[File.join(source, "index.html")] || urls[File.join(source, "index.md")]
    unless target
      target = register_attachment(site, source)
      urls[source] = target if target
    end
    target ||= path if node.name == "a" && path.start_with?("/") && File.extname(path) != ".md"
    unless target
      raise Jekyll::Errors::FatalException, "#{post.relative_path}: unresolved #{attribute} #{value.inspect}"
    end

    uri.path = File.join("/", site.config["baseurl"].to_s, target)
    node[attribute] = uri.normalize.to_s

    return unless node.name == "img"

    size = format.fetch("image_sizes", {})[File.basename(source)]
    if !size && File.extname(source).downcase == ".png" && File.file?(source)
      header = File.binread(source, 24)
      size = header.byteslice(16, 8).unpack("NN") if header.size == 24 && header.start_with?("\x89PNG\r\n\x1a\n".b)
    end
    node["width"], node["height"] = size.map(&:to_s) if size
  end

  # Jekyll skips ordinary files inside _posts. Publish only pictures used by
  # an article, including images pasted alongside a manuscript by its editor.
  def register_attachment(site, source)
    root = File.join(site.collections_path, "_posts")
    return unless source.start_with?(root + "/") && File.file?(source)
    return unless source.match?(/\.(?:avif|gif|jpe?g|png|svg|webp)\z/i)
    return unless File.realpath(source).start_with?(File.realpath(root) + "/")

    relative = Pathname.new(source).relative_path_from(Pathname.new(site.source))
    file = Jekyll::StaticFile.new(site, site.source, relative.dirname.to_s, relative.basename.to_s)
    site.static_files << file
    file.relative_path
  end
end

Jekyll::Hooks.register(:site, :post_read) { |site| Manuscripts.prepare(site) }
Jekyll::Hooks.register(:posts, :post_convert) { |post| Manuscripts.render(post) }
