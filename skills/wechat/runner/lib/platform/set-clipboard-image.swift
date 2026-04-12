import AppKit

guard CommandLine.arguments.count > 1 else {
    FileHandle.standardError.write(Data("usage: swift set-clipboard-image.swift <image-path>\n".utf8))
    exit(1)
}

let path = CommandLine.arguments[1]
guard let image = NSImage(contentsOfFile: path) else {
    FileHandle.standardError.write(Data("failed to load image\n".utf8))
    exit(2)
}

let pasteboard = NSPasteboard.general
pasteboard.clearContents()
pasteboard.writeObjects([image])
